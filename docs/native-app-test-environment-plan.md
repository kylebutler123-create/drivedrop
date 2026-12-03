# Proposed MoveAMotor iPhone test environment

**Prepared 3 December 2026. Not created, deployed or approved.** This plan provides a functional backend for the first internal TestFlight build while leaving production and the existing shared preview unchanged.

## Decision to approve

Create a separate test site at **https://qa.moveamotor.co.uk**, backed by a fresh synthetic-only database in a new **Free Supabase organization** and the existing Vercel hosting account. No new paid plan is included. Stop if the free quota is unavailable or a new charge is required.

The QA hostname will be reachable by the app and the internet. Account data will require MoveAMotor login; only pre-created tester accounts and fictional records will be used initially. This is a deliberately new public test endpoint, not permission to remove protection from the existing preview, repoint production domains, or place a Vercel bypass secret in an app. Public registration and unsupported side-effect routes must be disabled for this initial QA target before publication. Payments, outbound email and file uploads are initially unavailable.

## Proposed resources and cost boundary

| Item | Proposal and current evidence |
| --- | --- |
| Supabase organization | New organization named **MoveAMotor QA**, explicitly selecting **Free** in the authenticated Dashboard. The only currently visible organization uses the Pro plan. |
| Database project | New **moveamotor-qa**, London (`eu-west-2`), in the new Free organization only. No production/shared-preview data, credentials, files, scheduled jobs or financial fixtures will be copied. |
| Vercel | Separate **moveamotor-qa** project in the existing hosting account, using the reviewed native-app source. Use a preview runtime with its own environment configuration and map only the new QA hostname to it. Existing project settings and aliases remain unchanged. No new hosting plan or paid add-on is authorised. |
| Hostname | `qa.moveamotor.co.uk`, a subdomain of the existing domain. Check that the DNS name is unused before adding its record. No new domain registration or Supabase custom-domain add-on is needed. |
| Free eligibility | Supabase documents that Pro customers can retain two Free projects in a separate Free organization. No Free organization/project is visible now, but availability is **not guaranteed until the new organization's quota and project quote are checked**. |
| Free limits | Published Free limits: 500 MB database, 1 GB file storage, 5 GB egress, shared resources, and pausing after one week of inactivity. These are suitable for small synthetic QA; pausing can make the app unavailable until resumed. |
| Paid alternatives — not approved | The provider quoted a new project in the existing Pro organization at **US$10/month** and a branch at **US$0.01344/hour** (about US$9.68 over 30 days), plus applicable usage. Neither is a silent fallback if Free creation fails. |

The connected Supabase tools support `list_organizations`, `get_organization`, `get_cost` and `create_project`. They expose **no organization-creation or plan-selection operation**. The new Free organization therefore needs the authenticated Dashboard. After it exists, re-read its plan and run `get_cost` for its exact ID; proceed only with a zero-dollar quote and available free quota. `create_project` takes the organization ID, project name and region and inherits the organization's plan. No creation or cost-confirmation operation has been invoked for this plan.

No existing disposable hosted database was verified. The current preview contains historical QA records. The older AutoMove project is paused and has not been verified empty; it will not be restored, reset or repurposed.

## Initialization prerequisites

These steps are still to be implemented and verified after approval, before publishing the QA origin:

1. Pin the reviewed application revision. Prepare a QA-only initializer for an empty database, checking the new project ID and absence of existing application data before any DDL. Generate the Prisma portion using the installed Prisma 6 CLI's `migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`. This generates SQL for review; it does not execute it.
2. Complete the initializer for runtime objects absent from Prisma: `Notification`, `EmailChangeToken`, `MessageAttachment`, `TransporterPayoutDetails`, `TransportJob.vehicleType`, and the existing collection/delivery-report columns on `Booking`. Use reviewed definitions from repository migrations/baseline files. Do not replay the historical hosted migration chain, the production rollout script, scheduler setup, or their fixtures.
3. Include `MobileLoginRateLimit` exactly once. Prisma generation includes its table/index but not the SQL CHECK constraints or access controls; retain the reviewed limiter migration's hash/count constraints, RLS and revocations without executing a duplicate CREATE TABLE. Establish a named QA baseline migration and record its source revision.
4. Deny anonymous/authenticated Data API access to application tables, enable RLS, and verify effective privileges. Backend credentials belong only to this new project and only in server-side hosting configuration. No old project's service-role key is used. This initial environment is not a financial-schema or payment-workflow certification; financial mutation routes remain unavailable.
5. Rehearse the complete initializer and fixtures against an empty disposable local PostgreSQL database, then verify the new hosted schema and actual runtime credentials. A Prisma-only schema is insufficient: native overview uses the raw-SQL Notification table, and several web screens use additional raw columns.
6. Create at least two fictional customer accounts and two fictional transporter accounts, with random passwords delivered privately to the owner. Use reserved example email addresses, fictional addresses/vehicles, `dailyJobEmails=false`, and no real personal information. Seed labelled jobs, quotes, bookings and notifications covering active, delivered-awaiting-confirmation, unpaid and cancelled cases. Any display-only payment records must be visibly synthetic with provider `TEST` and no real provider identifiers. Do not reuse historical payment fixtures or create external transactions.

## Initial configuration and scope

| Configuration | Intended value or handling |
| --- | --- |
| `POSTGRES_PRISMA_URL` | New QA database connection only; stored as a server-side secret. |
| `MOBILE_APP_ENABLED` | `true` on the isolated QA target only, after migration/access checks. |
| Runtime environment | Vercel preview deployment, so environment handling remains non-production. |
| `NEXT_PUBLIC_APP_URL` | `https://qa.moveamotor.co.uk`. |
| Stripe credentials and webhooks | Absent. Connect/refund/payment creation settings remain disabled. Preview Checkout does not rely on the production-only pause flag, so no Stripe key is copied. |
| `RESEND_API_KEY` | Absent. Preview code can send email whenever this key exists; a false production email flag alone is insufficient. |
| `CRON_SECRET`, schedulers, monitoring callbacks | Absent/unconfigured; no existing jobs or callback secrets copied. |
| Supabase Storage credentials/buckets | Initially absent. Uploads/downloads requiring Storage are disabled with clear QA messaging. A later phase can provision fresh QA-only buckets and credentials. |
| Registration and account emails | Public sign-up disabled for this fixture-only target; reset/change-email delivery unavailable. Existing tester login and session checks remain available. |

Prepare and test the QA route restrictions and visible test-environment notice before exposure. No QA-only account controls or restrictions are implemented by this document.

The first functional build covers native login/logout, SecureStore, session coexistence/revocation, account isolation, overview/activity, delivery summaries and supported WebView handoff. It does not claim camera/photo/PDF uploads, email delivery, payment/bank returns or a complete booking lifecycle. Those need additional isolated services and acceptance tests.

## App configuration and release gates

Add **only** the approved QA hostname to `mobile/src/lib/links.ts`; its current allowlist would reject this subdomain. Configure an explicit TestFlight build profile with **store distribution** and `EXPO_PUBLIC_API_ORIGIN=https://qa.moveamotor.co.uk`. Do not use the ad hoc preview profile or rely on the current default production origin. No secret belongs in an `EXPO_PUBLIC_*` variable.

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
- Provider metadata and quotes read on 3 December 2026; local Prisma 6 CLI help and current repository source inspected. No paid resource, test endpoint, database, DNS record or build was created during preparation.
