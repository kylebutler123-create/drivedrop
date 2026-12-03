# MoveAMotor iPhone test environment — approved setup

**Approved by the owner on 3 December 2026; setup partly completed.** The separate Free Supabase organization/project and Vercel project now exist. The hosted database baseline and synthetic fixtures are verified through Supabase's SQL editor, and the protected QA deployment is READY. The QA domain is attached to the isolated branch, but its DNS is not configured; runtime credentials and functional app access remain unverified. Production and existing shared-preview data/access settings remain unchanged.

## Approved scope

The owner approved a separate test site at **https://qa.moveamotor.co.uk**, backed by a fresh synthetic-only database in a new **Free Supabase organization** and the existing Vercel hosting account. No new paid plan is included. Stop if a new charge is required.

The QA hostname will be reachable by the app and the internet. Account data will require MoveAMotor login; only pre-created tester accounts and fictional records will be used initially. This is a deliberately new public test endpoint, not permission to remove protection from the existing preview, repoint production domains, or place a Vercel bypass secret in an app. Public registration and unsupported side-effect routes must be disabled for this initial QA target before publication. Payments, outbound email and file uploads are initially unavailable.

## Created resources and cost boundary

| Item | Current evidence |
| --- | --- |
| Supabase organization | **MoveAMotor QA**, ID `ckuslouxqenvgkzjhror`, created on the **Free** plan in the authenticated Dashboard. |
| Database project | **moveamotor-qa**, ID `yfgalazccebwspcnprig`, London (`eu-west-2`), Nano, PostgreSQL **17.12**. Data API OFF, automatic API grants OFF. Only fresh synthetic fixtures were inserted; no production/shared-preview records, files or credentials were copied. |
| Vercel | Separate **moveamotor-qa** project `prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK`; Node 24, preview-only QA configuration, Vercel Authentication `all_except_custom_domains`. Deployment `dpl_81zs1rGyj4QhYL6X32rxWEe4ZxaS` is **READY**, API target `staging` (preview). Source `feature/iphone-qa` at `b5dab5de3f9d24b3628a2f344591bf2c186f5819` has `vercel.json` with no Cron jobs. The approved QA domain is attached to this branch; DNS remains pending. |
| Hostname | Approved `qa.moveamotor.co.uk`. DNS setup is blocked by the registrar's fresh Porkbun sign-in requirement. The Vercel domain attachment is verified; the DNS record is still pending. No new domain registration or Supabase custom-domain add-on is needed. |
| Free eligibility | The new organization and Nano project were created through the Dashboard on Free. The connector cannot access the new organization, so no connector project quote is claimed for it. No paid fallback or upgrade is approved. |
| Free limits | Published Free limits: 500 MB database, 1 GB file storage, 5 GB egress, shared resources, and pausing after one week of inactivity. These are suitable for small synthetic QA; pausing can make the app unavailable until resumed. |
| Paid alternatives — not approved | The provider quoted a new project in the existing Pro organization at **US$10/month** and a branch at **US$0.01344/hour** (about US$9.68 over 30 days), plus applicable usage. Neither is a silent fallback if Free creation fails. |

The connected Supabase tools expose no organization-creation/plan-selection operation and do not currently have permission for the new organization. The provisioning owner used the authenticated Dashboard to create the Free resources and its SQL editor to apply/verify the new baseline and seed. The existing Pro organization was not used for this project. No connector cost-confirmation operation was invoked.

No existing disposable hosted database was verified. The current preview contains historical QA records. The older AutoMove project is paused and has not been verified empty; it will not be restored, reset or repurposed.

## Initialization completed; runtime verification pending

The reviewed implementation is in [`scripts/qa-mobile`](../scripts/qa-mobile/README.md). It generates current Prisma DDL plus the four raw-only tables, eight raw columns and additional CHECK constraints, with RLS/revocations and empty-target safeguards. Ten rehearsal checks pass on PostgreSQL 17.5 and 19.0 through PGlite. The exact project-bound private bundle and its four matching passwords were rehearsed locally, then its baseline and seed were applied as complete transactions in the new hosted project's SQL editor.

Hosted `verify.sql` returned the following on 3 December:

| Check | Result |
| --- | --- |
| Target / baseline | `yfgalazccebwspcnprig` / `qa-mobile-v1`; fixtures seeded true |
| Application tables / RLS tables | 32 / 33, including the private installation marker |
| Forbidden client grants / non-fixture users / external payment identifiers | 0 / 0 / 0 |
| Users / transporter verifications / jobs | 4 / 2 / 7 |
| Quotes / bookings / display-only TEST payments / tracking events | 6 each |
| Messages / notifications | 4 each |
| Sessions / rate-limit rows | 0 / 0 before runtime testing |

There are two fictional customer/transporter pairs, random private passwords, reserved example email addresses and no real identity/bank/document records. Daily job email is disabled on all four accounts. The baseline/seed must **not** be rerun on this initialized project; preserve the private credential file that matches the applied hashes. SQL-editor application records the private QA marker, not a Prisma migration ledger.

The executor's native PostgreSQL TCP connectivity test was unreachable. SQL-editor verification proves schema/fixtures, **not application runtime credentials or connectivity**. Verify the deployed Prisma connection and actual QA HTTP login before claiming the backend functional. No real-device, payment, email or upload test has completed.

## Initial configuration and scope

| Configuration | Current value or handling |
| --- | --- |
| `POSTGRES_PRISMA_URL` | New QA database URL stored encrypted in the new project's preview environment. Runtime authentication/connectivity not yet verified. |
| `MOBILE_QA_MODE` / `MOBILE_APP_ENABLED` | Both configured `true` only in the isolated project's preview environment; included in the new preview deployment; HTTP functionality remains unverified. |
| `MOBILE_QA_DATABASE_PROJECT` | `yfgalazccebwspcnprig`, binding the QA guard to the isolated database. |
| Runtime environment | Preview-only configuration; Node 24; protected QA deployment READY. |
| `NEXT_PUBLIC_APP_URL` | Configured `https://qa.moveamotor.co.uk`. |
| Stripe credentials and webhooks | Absent. Connect/refund/payment creation settings remain disabled. Preview Checkout does not rely on the production-only pause flag, so no Stripe key is copied. |
| `RESEND_API_KEY` | Absent. Preview code can send email whenever this key exists; a false production email flag alone is insufficient. |
| `CRON_SECRET`, schedulers, monitoring callbacks | Absent/unconfigured; no existing jobs or callback secrets copied. |
| Supabase Storage credentials/buckets | Initially absent. Uploads/downloads requiring Storage are disabled with clear QA messaging. A later phase can provision fresh QA-only buckets and credentials. |
| Registration and account emails | Public sign-up disabled for this fixture-only target; reset/change-email delivery unavailable. Existing tester login and session checks remain available. |

QA route restrictions and a visible test-environment notice are implemented in source and must be verified in the deployed target before exposure. This setup record does not claim those hosted checks have passed. No Stripe, Resend, Storage credentials or Cron configuration were copied into the new Vercel project.

The first functional build covers native login/logout, SecureStore, session coexistence/revocation, account isolation, overview/activity, delivery summaries and supported WebView handoff. It does not claim camera/photo/PDF uploads, email delivery, payment/bank returns or a complete booking lifecycle. Those need additional isolated services and acceptance tests.

## App configuration and release gates

The approved QA hostname is now explicitly accepted by `mobile/src/lib/links.ts`. The `testflight-qa` profile in `mobile/eas.json` uses **store distribution**, the preview build environment and `EXPO_PUBLIC_API_ORIGIN=https://qa.moveamotor.co.uk`. Do not use the ad hoc preview profile or rely on the default production origin. No secret belongs in an `EXPO_PUBLIC_*` variable.

Before the first functional TestFlight build, verify:

- The QA health/API endpoints reach the QA app without a Vercel sign-in redirect; production and old preview aliases/protection are unchanged.
- Wrong credentials return 401, limits return 429 with Retry-After, and unavailable rate-limit storage fails closed with 503. Actual hosted schema permissions and independent-connection concurrency still need testing.
- Customer/transporter account data cannot cross accounts; admin native login remains denied; sessions coexist and revoke correctly.
- WebView POST handoff sets a private app cookie and remains on the QA origin. No token reaches external links.
- Public registration, unsupported uploads, email, cron and external financial actions are blocked/unavailable; the test notice and limitations are clear.
- Fixture counts and project identifiers demonstrate that all test writes stay in the new QA project. No real card, bank account, document or customer address is used.

A signed IPA can be built earlier solely to validate native compilation, signing and Apple processing, with explicitly unavailable login. It would not be a functional-app milestone. Because the API origin is bundled, building against today's default production origin would likely require another build for QA. Prefer resolving the approved QA origin and backend first; an earlier technical build must be labelled accordingly and must not trigger production API activation.

## Why not an extra schema in the existing preview?

Prisma's `?schema=mobile_qa` can redirect normal model/unqualified SQL access, but it is not a permission boundary. Existing recovery code explicitly references `public` financial tables and shared operations schemas. Storage uses project-wide service credentials and fixed buckets. Safe reuse would need a separate restricted database role, audited grants/search path, blocked routes, new Storage isolation and denial tests, while still sharing compute/failure impact. A fresh Free project is the simpler isolation boundary if quota permits.

## Sources checked

- [Supabase: retaining Free projects after upgrading to Pro](https://supabase.com/kb/troubleshooting/keeping-free-projects-after-pro-upgrade-Kf9Xm2)
- [Supabase pricing and Free limits](https://supabase.com/pricing)
- [Supabase billing FAQ](https://supabase.com/docs/guides/platform/billing-faq)
- [Supabase branch usage charges](https://supabase.com/docs/guides/platform/manage-your-usage/branching)
- [PostgreSQL schemas and privileges](https://www.postgresql.org/docs/17/ddl-schemas.html)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- Provider metadata, published limits and Pro alternatives were read on 3 December 2026. After approval the Free database and separate hosting project were created, hosted schema/fixtures verified and the protected QA preview built successfully. The QA branch domain is attached in Vercel. No paid plan, DNS record, functional HTTP login or iPhone build is claimed at this checkpoint.
