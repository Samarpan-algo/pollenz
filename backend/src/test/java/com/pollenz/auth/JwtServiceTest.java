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
		// Change the FIRST character of the signature (the last segment). Not the last one: a 32-byte
		// signature is 43 Base64URL characters, and the last character carries 2 unused bits, so swapping
		// it (for example A for B) can decode to the very same signature and the token would still pass.
		int sigStart = token.lastIndexOf('.') + 1;
		char first = token.charAt(sigStart);
		String tampered = token.substring(0, sigStart) + (first == 'A' ? 'B' : 'A') + token.substring(sigStart + 1);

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
