-- Supabase hardening, money guards and index fixes. Plain PostgreSQL: runs the same on Supabase,
-- docker-compose and Testcontainers.

-- 1. Row level security.
-- Supabase publishes every table in the public schema through its Data API (PostgREST), and the
-- project's anon key that unlocks it is public by design. Without RLS, anyone with that key could
-- read users.password_hash or rewrite pools. Enabling RLS with no policies denies the Data API roles
-- (anon, authenticated) everything. The backend connects as the table owner, which RLS does not
-- apply to (we do not use FORCE ROW LEVEL SECURITY), so the application is unaffected.
ALTER TABLE users        ENABLE ROW LEVEL SECURITY;
ALTER TABLE communities  ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships  ENABLE ROW LEVEL SECURITY;
ALTER TABLE pools        ENABLE ROW LEVEL SECURITY;
ALTER TABLE pool_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE pool_items   ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages     ENABLE ROW LEVEL SECURITY;
-- flyway_schema_history gets the same treatment in afterMigrate.sql: Flyway holds a lock on that
-- table while a migration runs, so altering it here would wait forever.

-- 2. Money is never negative. These columns are null until the host submits the order.
ALTER TABLE pools
    ADD CONSTRAINT pools_fees_non_negative_ck CHECK (fees_paise >= 0);

ALTER TABLE pool_members
    ADD CONSTRAINT pool_members_share_non_negative_ck CHECK (share_paise >= 0);

ALTER TABLE pool_items
    ADD CONSTRAINT pool_items_final_price_non_negative_ck CHECK (final_price_paise >= 0);

-- Same limit the chat service enforces (ChatService.MAX_BODY_LENGTH).
ALTER TABLE messages
    ADD CONSTRAINT messages_body_length_ck CHECK (char_length(body) BETWEEN 1 AND 1000);

-- 3. Indexes.
-- Community member lists filter memberships by community_id. The unique (user_id, community_id)
-- index cannot serve that, because community_id is its second column.
CREATE INDEX memberships_community_id_idx ON memberships (community_id);

-- The unique (pool_id, user_id) constraint already has an index that starts with pool_id, so this
-- separate one only costs writes.
DROP INDEX pool_members_pool_id_idx;

-- Chat history is "WHERE pool_id = ? ORDER BY id DESC LIMIT 200": a (pool_id, id) index answers it
-- without a sort, and still serves plain pool_id lookups.
DROP INDEX messages_pool_id_idx;
CREATE INDEX messages_pool_id_id_idx ON messages (pool_id, id);
