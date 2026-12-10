package com.pollenz;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {

	@Bean
	@ServiceConnection
	PostgreSQLContainer postgresContainer() {
		// The init script adds Supabase's Data API roles and grants, so tests run against the same
		// privileges a real Supabase project has.
		return new PostgreSQLContainer(DockerImageName.parse("postgres:17")).withInitScript("supabase-roles.sql");
	}

}
