-- =================================================================
-- LEARNPATH AI — PRODUCTION ROW LEVEL SECURITY & PRIVILEGE HARDENING (02_rls_policies.sql)
-- Matches live ai-learning-db (munzcpabkjiuxorgmrse) Step B hardening.
-- Safe, idempotent, zero-data-loss execution inside a single transaction.
-- Spring Boot connects via JDBC role `postgres` (rolbypassrls = true) and enforces JWT/RBAC.
-- Direct PostgREST (`anon` / `authenticated`) Data API access is fail-closed across all public tables.
-- =================================================================

BEGIN;

DO $$
DECLARE
    tbl RECORD;
    pol RECORD;
BEGIN
    -- 1. Enable RLS on every base table in schema public (active + legacy tables)
    FOR tbl IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
    LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl.tablename);
    END LOOP;

    -- 2. Drop any stale/draft policies cleanly before creating fail-closed policies
    FOR pol IN
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
    END LOOP;

    -- 3. Revoke direct table, sequence, and function privileges from PUBLIC, anon, authenticated
    -- Preserves full `postgres` (Spring Boot JDBC) and `service_role` privileges
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated';
        EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated';
    END IF;

    IF to_regprocedure('public.update_updated_at_column()') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated';
        EXECUTE 'ALTER FUNCTION public.update_updated_at_column() SET search_path = pg_catalog';
    END IF;

    -- 4. Harden default privileges for role postgres (Spring Boot & SQL Editor owner)
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated';
        EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated';
        EXECUTE 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated';
    END IF;

    -- 5. Create fail-closed policies across all public tables
    FOR tbl IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
    LOOP
        EXECUTE format(
            'CREATE POLICY %I ON public.%I FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)',
            'deny_direct_postgrest_' || tbl.tablename,
            tbl.tablename
        );
    END LOOP;
END $$;

COMMIT;
