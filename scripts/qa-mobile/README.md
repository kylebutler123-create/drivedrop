# Isolated mobile QA database

**Hosted initialization completed on 3 December 2026. Do not rerun the baseline or seed on this project.** The provisioning owner applied both complete transactions through the new Supabase project's authenticated SQL editor and ran `verify.sql`. PostgreSQL **17.12** reported the matching project marker, fixtures seeded, **32 application tables / 33 RLS tables**, zero forbidden client grants, zero non-fixture users, zero external payment identifiers, and the exact fixture counts below. Session and rate-limit counts were both zero at this checkpoint.

Subsequent deployed checks verified the Vercel database connection: **https://qa.moveamotor.co.uk/api/health** returned HTTP 200 with `ok=true`, version `aff3aac1d4e2`, at 03:23:42 on 3 December. Customer A browser login succeeded and showed only its two expected deliveries. The [sanitized HTTPS smoke report](../../docs/evidence/moveamotor-iphone-qa-https-2026-12-03.json) records **51/51 passing checks** covering all four native fixture logins, expected active counts 2/1/1/1, account-scoped reads, secure POST handoff, session coexistence/logout and QA route denials. The executor's earlier native PostgreSQL TCP probe was unreachable; it does not negate these deployed results. DNS/TLS and a public-access override limited to the QA domain are configured; QA Vercel aliases and the historical native preview remain protected. Initial zero Session/limiter counts above describe the pre-login checkpoint, not current runtime state.

The separate [hosted limiter report](../../docs/evidence/moveamotor-iphone-qa-rate-limit-2026-12-03.json) passed with exactly ten requests against unique nonexistent example accounts: eight 401 responses, then 429 with `Retry-After: 872`, followed by an independent account's 401. No fixture credentials or database reset was used, and fixture users were not locked out. Hosted limiter-storage failure, the IP-limit boundary, window reset, independent database-connection concurrency and real-device behaviour remain unverified. Runner tokens were revoked; the owner's separate browser session was retained.

The separate [hosted password-change report](../../docs/evidence/moveamotor-iphone-qa-password-change-2026-12-03.json) passed **13/13 checks** on synthetic Customer B only. Rotation and restoration preserved the current website session and revoked the controlled other native sessions; temporary and original-password logins authenticated Customer B with its expected delivery. **The original fixture password was restored** and all controlled sessions logged out. The private credentials bundle remains valid; do not reseed or regenerate passwords in response to this completed test.

The signed QA iOS build was subsequently uploaded and processed successfully by Apple; TestFlight shows **0.1.0 (1), Ready to Test**, uploaded at 03:46 UTC on 3 December. **MoveAMotor Owner Testing** contains one build and one internal owner tester, with automatic distribution off. The owner explicitly approved the invitation; Apple confirmed one tester added and status **Invited, Dec 3, 2026**. No sessions/devices are recorded yet, so invitation acceptance, installation and device checks remain pending. This release work requires no database initialization replay. See [the native release checkpoint](../../docs/native-app-foundation.md) for current group status.

These files initialize **only a newly created, empty QA Supabase project**. They never deploy code, enable a hosted flag, or connect to a database themselves. They must not be applied to production, historical preview or AutoMove. The preparation script rejects all three known project references; the SQL also refuses an existing application schema, Auth users, Storage objects/buckets or earlier QA installation.

Initialized target: `yfgalazccebwspcnprig`, organization `ckuslouxqenvgkzjhror` (MoveAMotor QA, Free), London/Nano. Data API and automatic API grants are OFF. The connector lacks access to this new organization, so provisioning used the authenticated Dashboard and SQL editor. The declared project marker cannot independently prove which hosted SQL editor or runtime connection is selected; keep checking exact target identity for future work.

## Source and generation

- `generate-baseline.cjs` generates `baseline.sql` from current Prisma 6.19.2 DDL plus `raw-supplement.sql`. It contacts no database and records source hashes in `schema-manifest.json`.
- The supplement contains four raw-only tables, eight raw columns and CHECK constraints from reviewed repository migrations/baseline definitions. It retains current Prisma defaults: booking `PENDING_PAYMENT`, cancellation fee 5000p.
- Exactly **32 public application tables** plus **one private `qa_mobile_control.installation` marker** are created. All 33 have RLS enabled; PUBLIC/anon/authenticated/service_role receive no application-table access, including PostgreSQL 17 MAINTAIN. The backend uses its new project’s server-side Prisma database connection, not a client Data API credential.
- No Storage buckets, object paths, HTTP extensions, Cron jobs, outbound provider settings, recovery schemas, financial audit triggers or copied records are created. This is **non-financial QA**, not a production payment baseline. Keep the separately implemented QA route guard active.

Regenerate after a reviewed Prisma/supplement change and rerun rehearsal:

```sh
node scripts/qa-mobile/generate-baseline.cjs
PGLITE_MODULE=/tmp/moveamotor-qa-pg17/node_modules/@electric-sql/pglite \
  node --test scripts/qa-mobile/rehearse.cjs
```

PGlite 0.3.14 / PostgreSQL 17.5 is installed outside the repository for the PostgreSQL 17 compatibility rehearsal. On another machine install that exact version in an isolated temporary prefix and point `PGLITE_MODULE` at the package directory. No repository dependency change is required. All ten checks also pass with PGlite 0.6.1 / PostgreSQL 19.0; neither run replaces hosted-connection verification.

## Prepare the private one-time bundle

The following command produced the already-applied private bundle. It is retained for reproducibility, not an instruction to regenerate credentials or reinitialize this project:

```sh
node scripts/qa-mobile/prepare.cjs \
  --project-ref yfgalazccebwspcnprig \
  --output-dir /tmp/moveamotor-qa-yfgalazccebwspcnprig
```

The output directory must not already exist and must be outside this repository. It is created with mode 0700; every file uses mode 0600. The script outputs only the directory path and status, never passwords or hashes. It refuses stale generated-source hashes and existing output directories, so reruns cannot silently change credentials.

| Private file | Use |
| --- | --- |
| `baseline.sql` | One complete project-bound baseline transaction. The repository template still contains a sentinel and intentionally refuses direct execution. |
| `seed.sql` | One complete transaction containing fictional fixture rows and bcrypt cost-12 password hashes. No plaintext passwords. |
| `credentials.json` | Four independently generated random 32-character passwords and test account identifiers, retained privately for the owner. Never commit, paste into SQL, print in logs or include in ordinary test evidence. |
| `manifest.json` | Target identity, SQL hashes, expected counts and application status. The retained target bundle now records SQL-editor application and verification; the generator initializes future bundles as prepared/not-applied. |

The bundle generator makes no database call. Keep the password file secure until the owner has received the test credentials; do not regenerate/rotate without coordinating already-applied hashes.

## Application procedure and remaining verification

Steps 1–4 below are complete for the target above. Step 5 has passed deployed health/browser login, the 51-check native/web HTTPS smoke run, the bounded account-limit check and the 13-check password rotation/restoration run; its remaining hosted edge cases and device checks are listed above. These steps document the one-time procedure and must not be replayed over the initialized database.

1. Confirm the new project ID in the authenticated Dashboard and that its status is healthy. Never paste these scripts into the existing production/shared-preview SQL editor. The isolated Vercel target has its mobile flag configured; verify each deployed runtime against the intended QA project.
2. Run the **complete private `baseline.sql`** in the new project's SQL editor as one paste/transaction, or apply that exact content as a named Supabase migration if the connector gains access. Do not split or replay historical Prisma migrations. The private marker records `qa-mobile-v1` and the current source schema hash; SQL-editor application does not create a Prisma migration ledger.
3. Run the **complete private `seed.sql`** once, in the same new project. It requires the matching baseline marker, empty application tables and no prior seed. A mismatched target, existing rows, incorrect final counts or a repeat rolls back.
4. Run `scripts/qa-mobile/verify.sql`. It is read-only and returns metadata/counts only. Expect the new project ref, baseline `qa-mobile-v1`, seeded true, 32 application tables, 33 RLS tables, zero forbidden client grants, zero non-fixture users and zero external payment identifiers.
5. Verify an actual deployed Prisma connection belongs to this new project and that login, shared rate limiting, session creation/revocation, overview and WebView reads work with the QA guards. Local rehearsal does not certify hosted roles, Vercel connectivity, multi-connection serializable concurrency or real-device behavior.

Initial fixture counts, confirmed through hosted `verify.sql` on 3 December:

| Table | Rows |
| --- | ---: |
| User | 4 |
| TransporterVerification | 2 |
| TransportJob | 7 |
| Quote | 6 |
| Booking | 6 |
| BookingPayment | 6 |
| TrackingEvent | 6 |
| Message | 4 |
| Notification | 4 |
| Every other application table | 0 |

Sessions and rate-limit rows become nonzero once login tests begin. There is one private installation marker. There are no administrator accounts, bank-detail rows, stored files, Stripe accounts/transfers/refunds or email tokens. Synthetic transporter approval is explicitly labelled as a fixture, not a real verification.

Account IDs are `qa-customer-a`, `qa-customer-b`, `qa-transporter-a`, `qa-transporter-b`; emails are respectively `customer.a@example.invalid`, `customer.b@example.invalid`, `transporter.a@example.invalid`, `transporter.b@example.invalid`. All disable daily job emails. Collection dates are seven days after bundle generation; regenerate only before initial application if a long delay makes fixtures stale.

Customer A has an active delivery, a delivered booking awaiting confirmation, an unpaid booking and a cancelled booking. Customer B owns a separate confirmed delivery and completed/confirmed booking. Expected native active counts: customer A **2**, customer B **1**, transporter A **1**, transporter B **1**. An additional future open job is available for read-only marketplace checks. Text messages are separated by booking; attachments are empty. Display-only payment rows use provider `TEST`; they represent no real funds.

## Local evidence

The ten rehearsal tests execute the generated baseline and seed in real PostgreSQL compiled to PGlite, with Supabase Auth/Storage schemas and client roles represented by minimal empty stubs. They verify unsafe-target/dirty-schema refusal, transactional repeat protection, table/default/RLS/access checks, all four bcrypt credentials, fixture ownership/visibility, raw web-read compatibility, limiter and other CHECK constraints, foreign keys, unique email, hashed session insertion/revocation and the operator verification query.

Local preparation changed no hosted project. Subsequently, only the newly approved QA project received the baseline and synthetic seed through the SQL editor. Production and historical preview were untouched. No reset/down migration is supplied. Failed transactions roll back; successful initializations must not be rerun over later QA activity.
