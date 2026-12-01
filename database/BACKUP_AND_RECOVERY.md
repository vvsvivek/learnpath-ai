# LearnPath AI — Database Backup, Recovery & Availability Strategy

## 1. Zero-Data-Loss Rules
- **NEVER** run `DROP TABLE`, `TRUNCATE`, `ddl-auto=create`, or `ddl-auto=create-drop` against production Supabase PostgreSQL.
- `application.properties` uses `spring.jpa.hibernate.ddl-auto=update` together with the non-destructive, transactional `DatabaseMigrationConfig`.
- Keep all credentials (`DB_URL`, `DB_USER`, `DB_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `BREVO_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`) strictly in environment variables or secrets managers — never commit them or embed them inside the Android APK.

## 2. Supabase Plan Limitations & Inactivity Rules
- **Supabase Free Tier:**
  - Automatically pauses projects after **7 days of inactivity**.
  - Does **not** include daily managed backups in the dashboard or Point-in-Time Recovery (PITR), and carries no uptime SLA.
  - A simple HTTP web ping does **not** wake/keep PostgreSQL compute active unless a real database connection/query hits PostgreSQL; even with scheduled checks, Free tier projects are still subject to usage limits, shared compute constraints, and policy changes.
- **Recommended Production Upgrade (Supabase Pro):**
  - Eliminates inactivity-based auto-pausing.
  - Enables managed daily logical backups and optional Point-in-Time Recovery (PITR).

## 3. Safe Logical Backup Command (Read-Only)
Execute on a trusted admin workstation with PostgreSQL client (`pg_dump`) installed and secrets loaded safely from environment variables:

```bash
# Linux / macOS
export PGPASSWORD="<YOUR_SUPABASE_DB_PASSWORD>"
pg_dump \
  --host="aws-0-ap-northeast-1.pooler.supabase.com" \
  --port=5432 \
  --username="postgres.<PROJECT_REF>" \
  --dbname="postgres" \
  --format=custom \
  --no-owner \
  --no-privileges \
  --file="learnpath_backup_$(date +%Y%m%d_%H%M%S).dump"
unset PGPASSWORD
```

```powershell
# Windows PowerShell
$env:PGPASSWORD = Read-Host -Prompt "Enter DB password" -AsSecureString | ForEach-Object { [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($_)) }
$stamp = Get-Date -Format "yyyyMMdd_HHmmss"
pg_dump -h aws-0-ap-northeast-1.pooler.supabase.com -p 5432 -U "postgres.<PROJECT_REF>" -d postgres -Fc --no-owner --no-privileges -f "learnpath_backup_$stamp.dump"
Remove-Item Env:\PGPASSWORD
```

Store `.dump` files encrypted in private storage (Google Drive Restricted / AWS S3 encrypted bucket) — never commit backups to Git.

## 4. Verification & Restoration Procedure
1. **Verify backup archive integrity before relying on it:**
   ```bash
   pg_restore --list learnpath_backup_YYYYMMDD_HHMMSS.dump | head -n 40
   ```
2. **Test restore into an isolated staging PostgreSQL database first** (never directly over live production without testing):
   ```bash
   pg_restore --clean --if-exists --no-owner --no-privileges --dbname="<STAGING_POSTGRES_URL>" learnpath_backup_YYYYMMDD_HHMMSS.dump
   ```
3. **Verify row counts and foreign-key integrity post-restore:**
   ```sql
   SELECT 'users' AS tbl, COUNT(*) FROM users
   UNION ALL SELECT 'courses', COUNT(*) FROM courses
   UNION ALL SELECT 'course_phases', COUNT(*) FROM course_phases
   UNION ALL SELECT 'quiz_attempts', COUNT(*) FROM quiz_attempts;
   ```
4. **Re-apply Row Level Security (RLS):**
   Execute `database/02_rls_policies.sql` in the Supabase SQL Editor after any restore.
