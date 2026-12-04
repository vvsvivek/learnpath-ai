-- =================================================================
-- LEARNPATH AI — ADDITIVE NON-BREAKING OTP STORAGE HARDENING MIGRATION
-- File: database/05_otp_hmac_migration.sql
-- Purpose: Widens public.email_otps.otp_code from VARCHAR(10) to
--          VARCHAR(128) to store keyed HMAC-SHA256 digests
--          ("hmac_sha256$<64-hex>") instead of plaintext 6-digit OTPs.
-- Safety:
--   * Idempotent & atomic single transaction (BEGIN ... COMMIT).
--   * Zero drops, zero truncates, zero row deletions.
--   * Fully backward-compatible with active 6-digit in-flight OTPs
--     and existing RLS / privilege restrictions.
-- Rollback:
--   * Existing 6-digit rows remain intact. If rolling back before
--     any HMAC OTPs remain active, expire pending HMAC rows first
--     or leave column width at VARCHAR(128).
-- =================================================================

BEGIN;

DO $$
DECLARE
    current_max_len integer;
BEGIN
    SELECT character_maximum_length
    INTO current_max_len
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'email_otps'
      AND column_name = 'otp_code';

    IF current_max_len IS NOT NULL AND current_max_len < 128 THEN
        ALTER TABLE public.email_otps
            ALTER COLUMN otp_code TYPE character varying(128);
    END IF;
END $$;

COMMIT;
