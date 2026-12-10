package com.pollenz.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

/** Plain unit tests: JwtService has no Spring or database dependency. */
class JwtServiceTest {

	private static final String SECRET = "unit-test-secret-that-is-at-least-32-bytes-long";

	private final JwtService jwt = new JwtService(SECRET, 24);

	@Test
	void issuedTokenParsesBackToTheUserId() {
		String token = jwt.issue(42L);

		assertThat(jwt.parseUserId(token)).contains(42L);
	}

	@Test
	void tokenSignedWithAnotherSecretIsRejected() {
		JwtService other = new JwtService("a-completely-different-secret-of-32-plus-bytes", 24);

		assertThat(jwt.parseUserId(other.issue(42L))).isEmpty();
	}

	@Test
	void tamperedTokenIsRejected() {
		String token = jwt.issue(42L);
		// Change one character of the signature (the last segment).
		char last = token.charAt(token.length() - 1);
		String tampered = token.substring(0, token.length() - 1) + (last == 'A' ? 'B' : 'A');

		assertThat(jwt.parseUserId(tampered)).isEmpty();
	}

	@Test
	void expiredTokenIsRejected() {
		JwtService alreadyExpired = new JwtService(SECRET, -1);

		assertThat(jwt.parseUserId(alreadyExpired.issue(42L))).isEmpty();
	}

	@Test
	void garbageIsRejected() {
		assertThat(jwt.parseUserId("not-a-jwt")).isEmpty();
		assertThat(jwt.parseUserId("")).isEmpty();
	}

	@Test
	void secretShorterThan32BytesFailsAtStartup() {
		assertThatThrownBy(() -> new JwtService("too-short", 24))
				.isInstanceOf(IllegalStateException.class)
				.hasMessageContaining("32 bytes");
	}

}
