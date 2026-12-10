package com.pollenz;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = "pollenz.scheduling.enabled=false")
@ActiveProfiles("test")
class PollenzApplicationTests {

	@Test
	void contextLoads() {
	}

}
