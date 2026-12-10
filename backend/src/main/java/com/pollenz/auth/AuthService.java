package com.pollenz.auth;

import java.time.Clock;
import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.pollenz.common.ApiException;
import com.pollenz.user.User;
import com.pollenz.user.UserRepository;
import com.pollenz.user.UserResponse;

@Service
public class AuthService {

	private final UserRepository users;
	private final PasswordEncoder encoder;
	private final JwtService jwt;
	private final Clock clock;
	/** A real BCrypt hash to check against when the email is unknown; see {@link #login}. */
	private final String dummyHash;

	public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt, Clock clock) {
		this.users = users;
		this.encoder = encoder;
		this.jwt = jwt;
		this.clock = clock;
		this.dummyHash = encoder.encode("dummy-password-for-unknown-emails");
	}

	@Transactional
	public AuthResponse register(RegisterRequest req) {
		String email = normalize(req.email());
		if (users.existsByEmail(email)) {
			throw emailTaken();
		}
		User user = new User(req.name().trim(), email, encoder.encode(req.password()), clock.instant());
		try {
			users.saveAndFlush(user);
		}
		catch (DataIntegrityViolationException ex) {
			// Concurrent registration with the same email: the unique constraint is the final guard.
			throw emailTaken();
		}
		return new AuthResponse(jwt.issue(user.getId()), UserResponse.from(user));
	}

	@Transactional(readOnly = true)
	public AuthResponse login(LoginRequest req) {
		User user = users.findByEmail(normalize(req.email())).orElse(null);
		// Run BCrypt even when the email is unknown. Skipping it would make those requests much faster,
		// and the response time alone would reveal which emails are registered.
		boolean passwordMatches = encoder.matches(req.password(),
				user == null ? dummyHash : user.getPasswordHash());
		if (user == null || !passwordMatches) {
			throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password");
		}
		return new AuthResponse(jwt.issue(user.getId()), UserResponse.from(user));
	}

	private static String normalize(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	private static ApiException emailTaken() {
		return new ApiException(HttpStatus.CONFLICT, "EMAIL_TAKEN", "Email is already registered");
	}

}
