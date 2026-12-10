package com.pollenz.auth;

import static com.pollenz.common.ApiExceptionAssertions.assertApiError;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import com.pollenz.user.User;
import com.pollenz.user.UserRepository;

/** Unit tests for AuthService with the repository, encoder and JWT service mocked. */
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	private static final Instant NOW = Instant.parse("2026-01-15T10:00:00Z");

	@Mock
	private UserRepository users;

	@Mock
	private PasswordEncoder encoder;

	@Mock
	private JwtService jwt;

	private AuthService service;

	@BeforeEach
	void setUp() {
		when(encoder.encode("dummy-password-for-unknown-emails")).thenReturn("dummy-hash");
		service = new AuthService(users, encoder, jwt, Clock.fixed(NOW, ZoneOffset.UTC));
	}

	@Test
	void registerStoresNormalizedEmailAndHashedPassword() {
		when(users.existsByEmail("asha@example.com")).thenReturn(false);
		when(encoder.encode("password123")).thenReturn("bcrypt-hash");
		when(users.saveAndFlush(any(User.class))).thenAnswer(inv -> withId(inv.getArgument(0), 7L));
		when(jwt.issue(7L)).thenReturn("token-7");

		AuthResponse response = service.register(new RegisterRequest(" Asha ", "Asha@Example.COM", "password123"));

		ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
		verify(users).saveAndFlush(saved.capture());
		assertThat(saved.getValue().getEmail()).isEqualTo("asha@example.com");
		assertThat(saved.getValue().getName()).isEqualTo("Asha");
		assertThat(saved.getValue().getPasswordHash()).isEqualTo("bcrypt-hash");
		assertThat(saved.getValue().getCreatedAt()).isEqualTo(NOW);
		assertThat(response.token()).isEqualTo("token-7");
		assertThat(response.user().id()).isEqualTo(7L);
	}

	@Test
	void registerWithTakenEmailFailsWithoutSaving() {
		when(users.existsByEmail("asha@example.com")).thenReturn(true);

		assertApiError(() -> service.register(new RegisterRequest("Asha", "asha@example.com", "password123")),
				HttpStatus.CONFLICT, "EMAIL_TAKEN");
		verify(users, never()).saveAndFlush(any());
	}

	@Test
	void concurrentRegistrationCaughtByUniqueConstraintIsEmailTaken() {
		when(users.existsByEmail("asha@example.com")).thenReturn(false);
		when(encoder.encode("password123")).thenReturn("bcrypt-hash");
		when(users.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("duplicate"));

		assertApiError(() -> service.register(new RegisterRequest("Asha", "asha@example.com", "password123")),
				HttpStatus.CONFLICT, "EMAIL_TAKEN");
	}

	@Test
	void loginWithCorrectPasswordIssuesToken() {
		User user = withId(new User("Asha", "asha@example.com", "bcrypt-hash", NOW), 7L);
		when(users.findByEmail("asha@example.com")).thenReturn(Optional.of(user));
		when(encoder.matches("password123", "bcrypt-hash")).thenReturn(true);
		when(jwt.issue(7L)).thenReturn("token-7");

		AuthResponse response = service.login(new LoginRequest("ASHA@example.com", "password123"));

		assertThat(response.token()).isEqualTo("token-7");
	}

	@Test
	void loginWithWrongPasswordIsRejected() {
		User user = withId(new User("Asha", "asha@example.com", "bcrypt-hash", NOW), 7L);
		when(users.findByEmail("asha@example.com")).thenReturn(Optional.of(user));
		when(encoder.matches("wrong-password", "bcrypt-hash")).thenReturn(false);

		assertApiError(() -> service.login(new LoginRequest("asha@example.com", "wrong-password")),
				HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");
		verify(jwt, never()).issue(any(Long.class));
	}

	@Test
	void loginWithUnknownEmailGivesTheSameErrorAsWrongPassword() {
		// Same code and message, so the API does not reveal which emails are registered.
		when(users.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

		assertApiError(() -> service.login(new LoginRequest("nobody@example.com", "password123")),
				HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS");
		// BCrypt still runs, so an unknown email takes as long as a wrong password.
		verify(encoder).matches("password123", "dummy-hash");
	}

	/** Simulates the id the database would generate on insert. */
	private static User withId(User user, long id) {
		ReflectionTestUtils.setField(user, "id", id);
		return user;
	}

}
