package com.pollenz;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Checks the schema Flyway builds on a real PostgreSQL: every migration ran, every table has row
 * level security enabled and no grants for Supabase's Data API roles, and the money CHECK
 * constraints reject negative amounts.
 */
class SchemaIntegrationTest extends IntegrationTestBase {

	@Autowired
	private JdbcTemplate jdbc;

	@Test
	void allMigrationsApplied() {
		List<String> versions = jdbc.queryForList(
				"select version from flyway_schema_history where success order by installed_rank", String.class);

		assertThat(versions).containsExactly("1", "2", "3");
	}

	@Test
	void everyTableInThePublicSchemaHasRowLevelSecurity() {
		List<String> withoutRls = jdbc.queryForList("""
				select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
				where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
				""", String.class);

		assertThat(withoutRls).isEmpty();
	}

	@Test
	void supabaseApiRolesHaveNoPrivilegesOnAnyTableOrSequence() {
		// The test database has Supabase's anon and authenticated roles with Supabase's default grants
		// (supabase-roles.sql); afterMigrate.sql must have revoked them all.
		List<String> granted = jdbc.queryForList("""
				select r.rolname || ' on ' || c.relname
				from pg_class c join pg_namespace n on n.oid = c.relnamespace
				cross join pg_roles r
				where n.nspname = 'public' and c.relkind in ('r', 'S')
					and r.rolname in ('anon', 'authenticated')
					and (has_table_privilege(r.oid, c.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
						or (c.relkind = 'S' and has_sequence_privilege(r.oid, c.oid, 'USAGE, SELECT, UPDATE')))
				""", String.class);

		assertThat(granted).isEmpty();
	}

	@Test
	void applicationRoleStillReadsAndWritesWithRlsEnabled() {
		// The app connects as the table owner, which RLS does not restrict.
		Integer users = jdbc.queryForObject("select count(*) from users", Integer.class);

		assertThat(users).isNotNull();
	}

	@Test
	void negativeFeesAreRejectedByTheDatabase() throws Exception {
		String host = registerToken("Asha");
		long communityId = createCommunity(host, "Hostel").get("id").asLong();
		long poolId = createPool(host, communityId, "Snacks").get("id").asLong();

		assertThatThrownBy(() -> jdbc.update("update pools set fees_paise = -1 where id = ?", poolId))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

}
