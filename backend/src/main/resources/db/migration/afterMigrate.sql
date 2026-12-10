-- Flyway callback: runs after every migrate, once the history table is no longer locked.
-- Everything here is idempotent, so running it on every start is safe, and it also covers tables
-- that future migrations add.

-- Same reason as the RLS block in V3: keep Supabase's Data API away from Flyway's history table.
ALTER TABLE flyway_schema_history ENABLE ROW LEVEL SECURITY;

-- Supabase grants its Data API roles (anon, authenticated) every privilege on new tables in the
-- public schema. RLS with no policies already hides every row from them; revoking the grants as
-- well means they cannot touch these tables even if a policy is added by mistake later. The roles
-- exist only on Supabase, so on plain PostgreSQL (docker-compose, Testcontainers) this does nothing.
DO $$
DECLARE
    api_role text;
BEGIN
    FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
            EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', api_role);
            EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', api_role);
        END IF;
    END LOOP;
END
$$;
