# LearnPath AI — Production Readiness & Security Hardening Final Report

**Updated:** 2026-12-04T15:16+05:30  
**Repository:** `d:\PROJECTS\AI-Learning-Platform` (`https://github.com/vvsvivek/learnpath-ai`)  
**Production Backend Target:** `https://ai-learning-backend-ztk7.onrender.com` (currently serving pre-hardening commit `c359323`)  
**Supabase Project:** `ai-learning-db` (`munzcpabkjiuxorgmrse`, host `db.munzcpabkjiuxorgmrse.supabase.co`, PostgreSQL `17.11.0.011`, `ap-northeast-1`)  
**Final Production Verdict:** **`NOT PRODUCTION READY`** — *All local codebase security hardening (including fail-closed PostgreSQL OTP schema guard in `DatabaseMigrationConfig`), backend unit/integration tests (`126/127` active pass), frontend dependency remediation (`0` vulnerabilities), and TypeScript/Jest/curriculum checks are **`PASS`**. Production release remains **`BLOCKED`** solely at external credential and approval gates: live Supabase backup, Render/GitHub secrets setup, `05_otp_hmac_migration.sql` execution, Git push to `production-release`, and post-deploy live verification.*

---

## 1. Executive Summary & Overall Status Matrix

| Audit / Engineering Area | Status | Evidence & Summary |
|---|---|---|
| **Priority 1: Frontend Dependency Vulnerabilities (`npm audit`)** | **PASS** | Resolved `19` initial advisories (`2` critical, `7` high, `10` moderate) down to **`0` vulnerabilities** in both `npm audit` and `npm audit --omit=dev`. Applied non-breaking `npm audit fix` (no `--force`) across `16` transitive packages, and uninstalled unused `react-native-markdown-display@7.0.2` (zero imports in code/tests/Android) which pulled unpatched `markdown-it@10.0.0` -> `linkify-it@2.2.0`. |
| **Priority 2: Production Database Backup & Recovery** | **BLOCKED** | `C:\Users\Vivek\Backups\learnpath-ai` still contains only the four `0`-byte Dec 1 `.dump` files and `%APPDATA%\postgresql\pgpass.conf` does not exist (`False`). Confirmed live Supabase host `db.munzcpabkjiuxorgmrse.supabase.co`, local `pg_dump (PostgreSQL) 17.11`, and local `postgresql-x64-17` service `Running` (`Automatic`), ready for masked desktop backup and isolated local restore. |
| **Priority 3: Production Secrets & Configuration** | **PASS (Repo Config) / NOT VERIFIED (Cloud Secrets)** | Code & config enforce distinct `OTP_HMAC_SECRET` (`>= 32` chars, zero fallback to `JWT_SECRET`) and `JWT_SECRET` (`>= 32` chars), failing closed (`IllegalStateException`) in production PostgreSQL deployments if missing/weak. Google OAuth fails closed when `GOOGLE_CLIENT_ID` is unset/mismatched. Live Render env vars and GitHub Actions Secrets (`SUPABASE_DB_URL`, `RENDER_BACKEND_URL`) remain `NOT VERIFIED` (`workflow 437110930` active, `total_count=0` runs). |
| **Priority 4: OTP Column Migration (`05_otp_hmac_migration.sql`)** | **PASS (Compatibility Verified) / BLOCKED (Approval & Backup Gate)** | Live read-only SQL verified `public.email_otps.otp_code` is `character varying(10)` (`total_otps = 73`, `active_otps = 0`, `max_otp_len = 6`). Migration script is atomic (`BEGIN ... COMMIT`), idempotent, non-destructive, and has a documented rollback. Awaiting verified backup + explicit user approval. |
| **Priority 5: Backend Tests, Build & Git Deployment Prep** | **PASS (Build & Tests) / BLOCKED (Push Approval)** | Re-ran `.\mvnw.cmd clean test package -B`: `127` tests (`126` passed, `0` failures, `0` errors, `1` skipped `BackendApplicationTests`), JAR packaged cleanly; `DatabaseMigrationConfig` aborts startup (`IllegalStateException`) if `email_otps.otp_code` `< 128` chars on PostgreSQL; secret grep `GREP_EXIT=1`. Clean scoped staging file list prepared (`main` -> `production-release`) excluding temporary/scratch files; awaiting explicit push approval after Gates 1–3. |
| **Priority 6: Live Production Verification** | **PASS (Unauthenticated Baseline) / BLOCKED (Post-Deploy E2E)** | Live probe against `https://ai-learning-backend-ztk7.onrender.com`: `/api/health` -> `HTTP 200 UP`, `/api/health/db` -> `HTTP 200 {"database":"UP"}`, `/api/main/catalogue` -> `HTTP 200`, and `/api/auth/me`, `/api/main/dashboard`, `/api/faculty/overview`, `/api/main/quiz/schema`, `/api/chat/sessions` -> `HTTP 401`. Post-hardening authenticated OTP, student/faculty isolation, quiz, Grok chatbot, and account-deletion live tests await deploy. |
| **Authentication & Session Security (Code)** | **PASS** | Dedicated `OTP_HMAC_SECRET` (`hmac_sha256$`), fail-closed `OTP_HMAC_SECRET` & `JWT_SECRET`, constant-time `MessageDigest.isEqual` JWT validation, `alg=HS256` & `exp` enforcement, fail-closed Google OAuth `idToken` verification, 256-stripe OTP lock, `>= 8` char password policy, SLF4J sanitized logs. |
| **RBAC, Ownership & Data Privacy (Code & RLS)** | **PASS** | Removed domain-based `isFaculty()` and `isEligibleFacultyEmail` bypasses, removed unauthenticated `?email=` user lookup, enforced cross-department isolation, restricted `/api/main/quiz/schema` read-only `ADMIN`-only, added `409` duplicate-approval guard, validated chat status allowlist, fixed topological FK cleanup in `deleteAccount`, `26/26` Supabase tables RLS fail-closed. |
| **Frontend Regression (`tsc`, `jest`, Audit Script)** | **PASS** | Post-remediation: `npx tsc --noEmit` (`0` errors), `npm test -- --watchAll=false` (`8/8` suites, `51/51` tests passed), `node scripts/verify_curriculum_and_recommendations.js` (`26/26` checks passed). |

---

## 2. Priority 1 Evidence — Frontend Dependency Remediation (`19` -> `0` Vulnerabilities)

### 2.1 Initial Audit & Exact Dependency Paths
Initial `npm audit --json` reported **`19` vulnerabilities (`2` critical, `7` high, `10` moderate)** (`12` production + `7` dev):

| Severity | Package | Vulnerable Range | Exact Parent Dependency Path(s) | Remediation Applied |
|---|---|---|---|---|
| **CRITICAL** | `cross-spawn` | `7.0.0 - 7.0.6` | `@react-native-community/cli-platform-android@20.2.0` -> `execa@5.1.1` -> `cross-spawn`; `eslint@8.57.1`; `react-native@0.87.1` -> `@react-native/debugger-shell@0.87.1` | Updated cleanly to `7.1.2` via `npm audit fix` |
| **CRITICAL** | `shell-quote` | `1.8.4 - 1.10.0` | `@react-native-community/cli-tools@20.2.0` -> `launch-editor@2.14.1`; `react-native@0.87.1` -> `react-devtools-core@6.1.5` | Updated cleanly to `1.12.0` via `npm audit fix` |
| **HIGH** | `body-parser` | `2.0.0 - 2.3.0` | `@react-native-community/cli@20.2.0` -> `@react-native-community/cli-server-api@20.2.0` | Updated cleanly to `2.4.0` via `npm audit fix` |
| **HIGH** | `joi` | `17.1.1 - 17.13.8` | `@react-native-community/cli@20.2.0` -> `@react-native-community/cli-config@20.2.0` / `cli-types@20.2.0` | Updated cleanly to `17.13.9` via `npm audit fix` |
| **HIGH** | `launch-editor` | `<= 2.14.1` | `@react-native-community/cli-platform-android@20.2.0` -> `@react-native-community/cli-tools@20.2.0` | Updated cleanly to `2.14.2` via `npm audit fix` |
| **HIGH** | `ws` | `6.0.0-6.2.6`, `7.0.0-7.5.13` | `cli-server-api@20.2.0` (`6.2.6`); `metro@0.87.1`, `@react-native/dev-middleware@0.87.1`, `react-devtools-core@6.1.5`, `react-native@0.87.1` (`7.5.13`) | Updated cleanly to `6.2.7` & `7.5.14` via `npm audit fix` |
| **HIGH** | `zod` | `< 4.6.6` | `@react-native/eslint-config@0.87.1` -> `eslint-plugin-react-hooks@7.1.1` -> `zod` / `zod-validation-error@4.0.2` | Updated cleanly to `4.6.7` via `npm audit fix` |
| **HIGH** | `linkify-it` | `<= 5.0.1` | `react-native-markdown-display@7.0.2` -> `markdown-it@10.0.0` -> `linkify-it@2.2.0` | Unused package removed (`npm uninstall react-native-markdown-display`) |
| **HIGH** | `markdown-it` | `<= 14.3.2` | `react-native-markdown-display@7.0.2` -> `markdown-it@10.0.0` | Unused package removed (`npm uninstall react-native-markdown-display`) |
| **MODERATE** | `react-native-markdown-display` | `*` (`7.0.2`) | Direct entry in `frontend/package.json` (`^7.0.2`) | Confirmed `0` imports across codebase/tests/Android -> uninstalled |
| **MODERATE** | `fast-xml-parser`, `qs`, `terser`, `minimatch`, `@typescript-eslint/*` (5) | Transitive | CLI/Metro/ESLint dev/build trees | Updated cleanly via `npm audit fix` (`fast-xml-parser@5.12.1`, `qs@6.17.1`, `terser@5.51.4`, `minimatch@11.0.10`, `@typescript-eslint/*@8.74.0`) |

### 2.2 Post-Remediation Frontend Verification
- `npm audit` -> **`found 0 vulnerabilities`**
- `npm audit --omit=dev` -> **`found 0 vulnerabilities`**
- `npx tsc --noEmit` -> **`0` errors (`PASS`)**
- `npm test -- --watchAll=false` -> **`8 passed, 8 total` suites, `51 passed, 51 total` tests (`PASS`)**
- `node scripts/verify_curriculum_and_recommendations.js` -> **`26 / 26 CHECKS PASSED (`100%`)` (`PASS`)**
- `git diff --stat frontend/package.json` -> Only `1 deletion` (`"react-native-markdown-display": "^7.0.2"`). Core React `19.2.3`, React Native `0.87.1`, React Navigation, SVG, Chart Kit, Jest, Babel, and Android packages remain untouched.

---

## 3. Verification Results Summary (Latest Runs)

### 3.1 Backend Test Suite & Build (`Set-Location backend; .\mvnw.cmd clean test package -B`)
- **Outcome:** `BUILD SUCCESS` (`backend/target/backend-0.0.1-SNAPSHOT.jar` built cleanly)
- **Test Counts (`127` total: `126` passed, `0` failures, `0` errors, `1` skipped):**
  - `AiAssistantServiceTest`: `23/23`
  - `AiRateLimitAndConcurrencyTest`: `10/10`
  - `AuthServiceTest`: `25/25`
  - `BackendApplicationTests`: `1` skipped (requires live `SPRING_DATASOURCE_URL`)
  - `CourseCatalogueAndValidationTest`: `17/17`
  - `EndToEndSecurityIntegrationTest`: `2/2`
  - `JwtServiceTest`: `5/5`
  - `PrivacyAndSecurityAuditTest`: `9/9`
  - `RecommendationAndProfileTest`: `16/16`
  - `StagingSecurityGuardTest`: `3/3`
  - `SubjectLearningPathAndQuizTest`: `16/16`

### 3.2 Live Production Read-Only Probe (`https://ai-learning-backend-ztk7.onrender.com`, Pre-Hardening `c359323`)
- `GET /api/health` -> `HTTP 200` (`{"status":"UP","service":"learnpath-ai-backend",...}`)
- `GET /api/health/db` -> `HTTP 200` (`{"status":"UP","database":"UP",...}`)
- `GET /api/main/catalogue` -> `HTTP 200` (public curriculum catalog)
- Unauthenticated `GET /api/auth/me`, `/api/main/dashboard`, `/api/faculty/overview`, `/api/main/quiz/schema`, `/api/chat/sessions` -> **`HTTP 401`** (no student/faculty PII accessible without JWT).

---

## 4. Secret Generation, Backup, Migration & Deployment Gates

### Gate 1 — Create Verified Supabase Production Backup (Action Required by User — `BLOCKED`)
Because no DB password exists in `.pgpass` or environment variables (and existing files in `C:\Users\Vivek\Backups\learnpath-ai` from Dec 1 are `0` bytes), run this masked command locally using your PostgreSQL `17.11` tools:
```powershell
$pw = Read-Host -AsSecureString "Enter Supabase postgres DB password"
$env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($pw))
$ts = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpPath = "C:\Users\Vivek\Backups\learnpath-ai\learnpath-prod-$ts.dump"
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" `
  --host="db.munzcpabkjiuxorgmrse.supabase.co" `
  --port=5432 `
  --username="postgres" `
  --dbname="postgres" `
  --format=custom `
  --no-owner `
  --no-acl `
  --file="$dumpPath"
$env:PGPASSWORD = ""
Get-Item $dumpPath | Select-Object Name, Length
Get-FileHash -Path $dumpPath -Algorithm SHA256 | Tee-Object -FilePath "$dumpPath.sha256.txt"
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" --list "$dumpPath" > "$dumpPath.manifest.txt"
```
*(If IPv6 direct host `db.munzcpabkjiuxorgmrse.supabase.co` is unreachable on your network, replace `--host` and `--username` with your Supabase Session Pooler host/username `postgres.munzcpabkjiuxorgmrse` on port `5432`.)*

Then run the isolated local restore test against the running local `postgresql-x64-17` Windows service (never production):
```powershell
$localPw = Read-Host -AsSecureString "Enter local PostgreSQL 17 password"
$env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($localPw))
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -U postgres -c "DROP DATABASE IF EXISTS learnpath_restore_test; CREATE DATABASE learnpath_restore_test;"
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -U postgres -d learnpath_restore_test --no-owner --no-acl "$dumpPath"
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -U postgres -d learnpath_restore_test -c "\dt public.*"
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -U postgres -d learnpath_restore_test -c "SELECT 'users' AS tbl, count(*) FROM public.users UNION ALL SELECT 'courses', count(*) FROM public.courses UNION ALL SELECT 'course_phases', count(*) FROM public.course_phases UNION ALL SELECT 'quiz_attempts', count(*) FROM public.quiz_attempts UNION ALL SELECT 'email_otps', count(*) FROM public.email_otps UNION ALL SELECT 'chat_sessions', count(*) FROM public.chat_sessions;"
$env:PGPASSWORD = ""
```

### Gate 2 — Configure Render & GitHub Actions Secrets (`BLOCKED` — Dashboard Access Required)
Generate two **distinct** 256-bit secrets via CSPRNG (never `Get-Random`):
```powershell
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```
```bash
openssl rand -base64 32
```
1. **Render (`ai-learning-backend` -> Environment):** Set distinct `OTP_HMAC_SECRET` (`>= 32` chars) and `JWT_SECRET` (`>= 32` chars); set `GOOGLE_CLIENT_ID` if Google OAuth is enabled; verify `BREVO_API_KEY` & `GROK_API_KEY`.
2. **GitHub (`Settings -> Secrets and variables -> Actions`):** Set `SUPABASE_DB_URL` (with `sslmode=require`) and `RENDER_BACKEND_URL` (`https://ai-learning-backend-ztk7.onrender.com`).

### Gate 3 — Production OTP Migration (`BLOCKED` — Requires Verified Backup + Explicit Approval)
Live check confirmed `public.email_otps.otp_code` is `character varying(10)` (`total_otps = 73`, `active_otps = 0`, `max_otp_len = 6`). With your verified backup and explicit approval, run `database/05_otp_hmac_migration.sql`:
```sql
BEGIN;
DO $$
DECLARE current_max_len integer;
BEGIN
    SELECT character_maximum_length INTO current_max_len
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'email_otps' AND column_name = 'otp_code';
    IF current_max_len IS NOT NULL AND current_max_len < 128 THEN
        ALTER TABLE public.email_otps ALTER COLUMN otp_code TYPE character varying(128);
    END IF;
END $$;
COMMIT;
```
**Rollback SQL:**
```sql
TRUNCATE TABLE public.email_otps;
ALTER TABLE public.email_otps ALTER COLUMN otp_code TYPE character varying(10);
```

### Gate 4 — Scoped Git Commit, Push & Deploy (`BLOCKED` — Requires Explicit Approval After Gates 1–3)
Stage **only** the verified production-hardening files (excluding scratch/temporary untracked artifacts):
```powershell
git add .github/workflows/supabase-keepalive-and-health.yml render.yaml backend/render.yaml `
  backend/src/main/ backend/src/test/ database/05_otp_hmac_migration.sql `
  frontend/package.json frontend/package-lock.json PRODUCTION_READINESS_FINAL_REPORT.md
```
Then (only after explicit approval and Gates 1–3): commit cleanly, push to `origin/main` & `origin/production-release`, verify Render deployment commit hash, trigger manual GitHub Actions `workflow_dispatch`, and run authenticated post-deploy E2E verification.

---

## 5. Prioritized Remaining Risks
1. **CRITICAL:** Do not deploy hardened `AuthService` to Render before executing `05_otp_hmac_migration.sql` and setting `OTP_HMAC_SECRET` in Render.
2. **HIGH:** Production backup is still missing (`0`-byte Dec 1 dumps only).
3. **HIGH:** Free-tier Render sleep (`~154s` cold boot) and Supabase Free pause window require `SUPABASE_DB_URL` + `RENDER_BACKEND_URL` secrets configured and a verified GitHub Actions run (`total_count=0` currently).
4. **MEDIUM:** Render runtime logs, memory metrics, live authenticated write E2E on hardened code, and compiled Android APK binary remain `NOT VERIFIED` until deployment completes.
5. **LOW:** `5` unindexed FKs reported by Supabase performance advisor and `4` legacy unlinked `chat_sessions.user_id` rows can be indexed/reconciled in a follow-up maintenance migration.
