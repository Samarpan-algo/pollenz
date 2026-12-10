-- Runs once when the Testcontainers PostgreSQL starts, before Flyway. Recreates the part of a new
-- Supabase project that matters for security: the Data API roles, and default privileges that
-- give them everything on tables and sequences created later in the public schema.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;
