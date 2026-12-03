# MoveAMotor iPhone test environment — approved setup

**Approved by the owner on 3 December 2026; isolated QA site online, iOS build Ready to Test and owner invited.** The separate Free Supabase database has a verified baseline and synthetic fixtures. The QA deployment is READY at **https://qa.moveamotor.co.uk**, with DNS/TLS, database health, Customer A browser login, **51 passing HTTPS smoke checks**, the separate account-limit check and **13 passing password-change checks**. Apple processing, internal build assignment and the explicitly approved owner invitation are complete. Invitation acceptance, outstanding hosted edge cases and iPhone installation/device checks remain pending. Production and existing shared-preview data/access settings remain unchanged.

## Approved scope

The owner approved a separate test site at **https://qa.moveamotor.co.uk**, backed by a fresh synthetic-only database in a new **Free Supabase organization** and the existing Vercel hosting account. No new paid plan is included. Stop if a new charge is required.

The QA hostname is reachable by the app and the internet. Account data requires MoveAMotor login; only pre-created tester accounts and fictional records are used initially. This is a deliberately new public test endpoint, not permission to remove protection from the existing preview, repoint production domains, or place a Vercel bypass secret in an app. Public registration and unsupported side-effect routes are disabled by the QA guard. Payments, outbound email and file uploads are initially unavailable.

## Created resources and cost boundary

| Item | Current evidence |
| --- | --- |
| Supabase organization | **MoveAMotor QA**, ID `ckuslouxqenvgkzjhror`, created on the **Free** plan in the authenticated Dashboard. |
| Database project | **moveamotor-qa**, ID `yfgalazccebwspcnprig`, London (`eu-west-2`), Nano, PostgreSQL **17.12**. Data API OFF, automatic API grants OFF. Only fresh synthetic fixtures were inserted; no production/shared-preview records, files or credentials were copied. |
| Vercel | Separate **moveamotor-qa** project `prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK`; Node 24, preview-only QA configuration, Vercel Authentication `all_except_custom_domains`. Deployment `dpl_2qEjt5Kn4xNHNeFkivRvxXZNt3ct` is **READY** and serves the canonical QA domain. Source `feature/iphone-qa`, runtime version `aff3aac1d4e2`, has no Cron jobs. A protection override applies only to the approved QA custom-domain alias; QA `vercel.app` aliases and the historical native preview still return HTTP 302 to Vercel sign-in. |
| Hostname | `qa.moveamotor.co.uk` is attached to the isolated QA branch. Porkbun `qa` CNAME points to `ea030cc0798fec86.vercel-dns-016.com` with TTL 600; Vercel reports `misconfigured=false`. TLS certificate `cert_yPi0JnngOGYOERP4xD9ubGfV` is issued with automatic renewal. No domain registration or Supabase custom-domain add-on was purchased. |
| Free eligibility | The new organization and Nano project were created through the Dashboard on Free. The connector cannot access the new organization, so no connector project quote is claimed for it. No paid fallback or upgrade is approved. |
| Free limits | Published Free limits: 500 MB database, 1 GB file storage, 5 GB egress, shared resources, and pausing after one week of inactivity. These are suitable for small synthetic QA; pausing can make the app unavailable until resumed. |
| Paid alternatives — not approved | The provider quoted a new project in the existing Pro organization at **US$10/month** and a branch at **US$0.01344/hour** (about US$9.68 over 30 days), plus applicable usage. Neither is a silent fallback if Free creation fails. |

The connected Supabase tools expose no organization-creation/plan-selection operation and do not currently have permission for the new organization. The provisioning owner used the authenticated Dashboard to create the Free resources and its SQL editor to apply/verify the new baseline and seed. The existing Pro organization was not used for this project. No connector cost-confirmation operation was invoked.

No existing disposable hosted database was verified. The current preview contains historical QA records. The older AutoMove project is paused and has not been verified empty; it will not be restored, reset or repurposed.

## Initialization and deployed checks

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

The executor's native PostgreSQL TCP probe was unreachable, but subsequent deployed checks verified the Vercel-to-database path: at **03:23:42 on 3 December**, `/api/health` returned HTTP 200 with `ok=true` and version `aff3aac1d4e2`. Customer A signed in through the browser and saw one quote request and two deliveries, limited to `active-a` and `awaiting-a`, with the fictional-data notice visible. The initial health response was 503 because Prisma could not validate the Supabase certificate chain; bundling the public Supabase CA and tracing it into the deployment fixed this while preserving strict TLS validation.

The public login page returns HTTP 200 with no-index/no-store controls. The [sanitized HTTPS smoke report](evidence/moveamotor-iphone-qa-https-2026-12-03.json) records **51 passed, zero failed**, from 03:23:51 to 03:26:59 against `aff3aac1d4e2`: all four fixture native logins; active counts 2/1/1/1; owned reads and cross-pair message denial; secure same-origin POST handoff; website/native session coexistence and targeted logout; blocked mutation, registration, email, payment, storage, cron and page-POST routes; and rejected-password-change session preservation. The runner revoked its tokens and retained the owner's separate browser session. No real-device, successful payment, email delivery or upload test has completed.

The separate [hosted rate-limit report](evidence/moveamotor-iphone-qa-rate-limit-2026-12-03.json) records exactly ten requests using unique nonexistent example accounts: attempts 1–8 returned 401, attempt 9 returned 429 with `Retry-After: 872`, and an independent account immediately returned 401. No fixture account or counter reset was used. This verifies invalid-account rejection and the account limit without locking out the fixture users; it does not test the IP boundary or window reset.

The [hosted password-change report](evidence/moveamotor-iphone-qa-password-change-2026-12-03.json) passed **13/13 checks** using only synthetic Customer B. Successful rotation and subsequent restoration of the original fixture password preserved the same current website session and revoked the controlled other native sessions. Both temporary and restored passwords authenticated the correct account; the restored login read only Customer B's delivery. The original password was restored and all controlled sessions logged out. No other account, password value or session value appears in the test evidence.

## Initial configuration and scope

| Configuration | Current value or handling |
| --- | --- |
| `POSTGRES_PRISMA_URL` | New QA database URL stored encrypted in the new project's preview environment. Deployed database health and Customer A browser login verified; strict certificate validation uses the bundled public Supabase CA. |
| `MOBILE_QA_MODE` / `MOBILE_APP_ENABLED` | Both configured `true` only in the isolated project's preview environment; the 51-check native/web HTTPS smoke run passed. Remaining hosted edge cases are listed below. |
| `MOBILE_QA_DATABASE_PROJECT` | `yfgalazccebwspcnprig`, binding the QA guard to the isolated database. |
| Runtime environment | Preview-only configuration; Node 24; QA deployment READY. Only `qa.moveamotor.co.uk` has the approved public alias override; Vercel aliases remain protected. |
| `NEXT_PUBLIC_APP_URL` | Configured `https://qa.moveamotor.co.uk`. |
| Stripe credentials and webhooks | Absent. Connect/refund/payment creation settings remain disabled. Preview Checkout does not rely on the production-only pause flag, so no Stripe key is copied. |
| `RESEND_API_KEY` | Absent. Preview code can send email whenever this key exists; a false production email flag alone is insufficient. |
| `CRON_SECRET`, schedulers, monitoring callbacks | Absent/unconfigured; no existing jobs or callback secrets copied. |
| Supabase Storage credentials/buckets | Initially absent. Uploads/downloads requiring Storage are disabled with clear QA messaging. A later phase can provision fresh QA-only buckets and credentials. |
| Registration and account emails | Public sign-up disabled for this fixture-only target; reset/change-email delivery unavailable. Existing tester login and session checks remain available. |

The deployed QA mutation guard and unsupported side-effect routes returned 403 in the HTTPS smoke run; the signed-in browser showed the test-environment notice. No Stripe, Resend, Storage credentials or Cron configuration were copied into the new Vercel project.

The first functional build covers native login/logout, SecureStore, session coexistence/revocation, account isolation, overview/activity, delivery summaries and supported WebView handoff. It does not claim camera/photo/PDF uploads, email delivery, payment/bank returns or a complete booking lifecycle. Those need additional isolated services and acceptance tests.

## App configuration and release gates

The approved QA hostname is now explicitly accepted by `mobile/src/lib/links.ts`. The `testflight-qa` profile in `mobile/eas.json` uses **store distribution**, the preview build environment and `EXPO_PUBLIC_API_ORIGIN=https://qa.moveamotor.co.uk`. Do not use the ad hoc preview profile or rely on the default production origin. No secret belongs in an `EXPO_PUBLIC_*` variable.

Deployed prerequisites already verified: QA health/native login without Vercel sign-in, four fixture account overviews, owned reads and cross-pair message denial, secure same-origin POST handoff, website/native coexistence and targeted logout, and unsupported side-effect route denials. The database marker, initial fixture counts and exact QA project binding are recorded above. QA Vercel aliases and the historical preview remain protected. No real card, bank account, document or customer address was used.

The remaining checks must not be represented as completed:

- Hosted limiter-storage failure returning 503, the IP-limit boundary, window reset and independent database-connection concurrency. The initial SQL-editor privilege check and local limiter tests are separate evidence from the successful hosted account-limit test.
- No admin fixture exists; native admin denial is covered locally, not by the hosted smoke runs. Successful password rotation/restoration and controlled other-session revocation are now verified separately above.
- Real-iPhone SecureStore, expiry/revocation, WebView cookie/navigation behaviour, external-link token safety, accessibility and visible QA limitations. An HTTP handoff test cannot establish device behaviour.

The API origin is bundled, so use the explicit `testflight-qa` profile and keep production API activation separate. The first [QA iOS build](https://expo.dev/accounts/moveamotor/projects/moveamotor/builds/6031a953-d555-4403-a34e-953376d0b344) **FINISHED successfully at 03:32:20.776 UTC**, with a signed IPA artifact and no error. It uses STORE distribution, a physical-device target, version `0.1.0`, build `1`, source `5ebf451`. The owner imported the approved Developer team upload key; Expo confirmed it saved at 03:44 UTC. [EAS submission](https://expo.dev/accounts/moveamotor/projects/moveamotor/submissions/e4064ac3-c760-4c90-a8a9-444b9011227b) uploaded that existing build successfully with automatic TestFlight setup disabled, upload time 03:46 UTC. Apple processing completed: **0.1.0 (1), Ready to Test**, build ID `45fc2d07-f09f-4c34-aaf7-3851eea315cf`, displayed expiry 90 days.

Internal group **MoveAMotor Owner Testing** (`d390b06d-bf45-40e6-870c-929b4a78d352`) has automatic distribution off, **one build and one internal owner tester**. What to Test is saved with fictional-data/login guidance, supported sign-in and read-only navigation checks, and the unavailable creation/messaging/payment/email/upload actions. After explicit owner approval, the invitation was sent; Apple confirmed one tester added and shows **Invited, Dec 3, 2026**. No sessions/devices are recorded yet. Native compilation, signing, upload, Apple processing, build assignment and invitation are complete. A functional iPhone milestone still needs invitation acceptance, installation and device checks.

## Why not an extra schema in the existing preview?

Prisma's `?schema=mobile_qa` can redirect normal model/unqualified SQL access, but it is not a permission boundary. Existing recovery code explicitly references `public` financial tables and shared operations schemas. Storage uses project-wide service credentials and fixed buckets. Safe reuse would need a separate restricted database role, audited grants/search path, blocked routes, new Storage isolation and denial tests, while still sharing compute/failure impact. A fresh Free project is the simpler isolation boundary if quota permits.

## Sources checked

- [Supabase: retaining Free projects after upgrading to Pro](https://supabase.com/kb/troubleshooting/keeping-free-projects-after-pro-upgrade-Kf9Xm2)
- [Supabase pricing and Free limits](https://supabase.com/pricing)
- [Supabase billing FAQ](https://supabase.com/docs/guides/platform/billing-faq)
- [Supabase branch usage charges](https://supabase.com/docs/guides/platform/manage-your-usage/branching)
- [PostgreSQL schemas and privileges](https://www.postgresql.org/docs/17/ddl-schemas.html)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- Provider metadata, published limits and Pro alternatives were read on 3 December 2026. After approval the Free database and separate hosting project were created, hosted schema/fixtures verified, and the isolated QA site deployed with DNS/TLS and a domain-only public-access override. Database health, Customer A browser login, 51 HTTPS smoke checks, the account-limit check and 13 password-change checks are verified. The signed iOS IPA was built, uploaded, processed by Apple and assigned to the internal group; the explicitly approved owner invitation was sent. No paid plan, accepted invitation, iPhone installation or real-device test is claimed at this checkpoint.
