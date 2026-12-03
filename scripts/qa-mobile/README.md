# Isolated mobile QA database

These files initialize **only a newly created, empty QA Supabase project**. They never deploy code, enable a hosted flag, or connect to a database themselves. They must not be applied to production, historical preview or AutoMove. The preparation script rejects all three known project references; the SQL also refuses an existing application schema, Auth users, Storage objects/buckets or earlier QA installation.

Approved target reported by the provisioning owner: `yfgalazccebwspcnprig`, organization `ckuslouxqenvgkzjhror` (MoveAMotor QA, Free), London. Re-confirm that exact project is healthy and selected in the SQL editor before applying anything. The declared project marker cannot independently prove which hosted SQL editor is selected. Existing Data API OFF / automatic API grants OFF settings should remain off.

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

After the target identity is independently confirmed:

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
| `manifest.json` | Target identity, prepared/not-applied status, SQL hashes and expected counts. |

The bundle generator makes no database call. Keep the password file secure until the owner has received the test credentials; do not regenerate/rotate without coordinating already-applied hashes.

## Apply and verify

1. Confirm the new project ID in the authenticated Dashboard and that its status is healthy. Keep `MOBILE_APP_ENABLED` off until initialization and actual runtime access checks pass. Never paste these scripts into the existing production/shared-preview SQL editor.
2. Run the **complete private `baseline.sql`** in the new project's SQL editor as one paste/transaction, or apply that exact content as a named Supabase migration if the connector gains access. Do not split or replay historical Prisma migrations. The private marker records `qa-mobile-v1` and the current source schema hash; SQL-editor application does not create a Prisma migration ledger.
3. Run the **complete private `seed.sql`** once, in the same new project. It requires the matching baseline marker, empty application tables and no prior seed. A mismatched target, existing rows, incorrect final counts or a repeat rolls back.
4. Run `scripts/qa-mobile/verify.sql`. It is read-only and returns metadata/counts only. Expect the new project ref, baseline `qa-mobile-v1`, seeded true, 32 application tables, 33 RLS tables, zero forbidden client grants, zero non-fixture users and zero external payment identifiers.
5. Verify an actual deployed Prisma connection belongs to this new project and that login, shared rate limiting, session creation/revocation, overview and WebView reads work with the QA guards. Local rehearsal does not certify hosted roles, Vercel connectivity, multi-connection serializable concurrency or real-device behavior.

Initial expected fixture counts:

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

No current hosted project was changed during this preparation. No reset/down migration is supplied. Failed transactions roll back; successful initializations must not be rerun over later QA activity.
