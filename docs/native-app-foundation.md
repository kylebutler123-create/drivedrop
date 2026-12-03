# MoveAMotor iPhone and Android preparation — 3 December 2026

The immediate milestone is an internal iPhone TestFlight build. Apple setup has reached an App Store Connect app record and validated iOS signing credentials stored in Expo, while Google device/phone verification remains pending. No IPA has been built or uploaded; the app is not published.

## Existing foundation

- Renamed the native app and all app-facing copy to MoveAMotor. Production links and the default API origin use `https://moveamotor.co.uk`; existing reviewed Vercel preview origins remain supported.
- Set the iOS/Android identifier to `uk.co.moveamotor.app`, Expo slug and URL scheme to `moveamotor`, and native platforms to iOS/Android. Apple has registered the bundle identifier, and the native configuration is linked to the owner’s Expo project.
- Reused the marketplace pin icon. Upgraded compatible Expo SDK 58 packages and added the required native `expo-font` dependency for tab icons.
- Preserved native customer/transporter sign-in, overview, activity, account, delivery summaries and directions. Marketplace forms, messaging, payments and account management reuse controlled web screens.
- Split the misleading Quotes and messages action into separate working actions. Collection dates use UK time.
- Matched the website's active delivery rules: exclude unpaid bookings for both roles; keep delivered customer bookings awaiting their confirmation; put delivered transporter bookings in completed history. Read-only API results remain owner-scoped with bounded queries and limited fields.
- Preserve website session-cookie and token protocol identifiers for compatibility. Administrator access remains on the website; native admin login is not implemented.
- Isolate the mobile TypeScript project from the website's compiler.

## Changes on 3 December

- Website and native login share the existing Session table through a bounded session store. A new login retains the four newest sessions and adds the new session. Serializable transactions and conflict retries protect the five-session cap.
- Password changes retain the current authenticated session and revoke the user's other browser/native sessions.
- Native login uses shared PostgreSQL rate-limit counters and returns HTTP 503 if the limiter is unavailable. `MobileLoginRateLimit` is now included in the isolated QA database baseline; production and historical preview still have no limiter migration applied. This supersedes the earlier statement that no migration was needed.
- Retrying a failed private WebView clears the redirected window URL and repeats the authenticated POST handoff.
- Public registration, password-reset and information links now follow the validated API origin, preventing preview builds from sending users into production account flows.
- iOS configuration now records the registered Apple team and App Store Connect submission target. Expo's generated Info.plist sets `ITSAppUsesNonExemptEncryption=false` for the current system HTTPS/Keychain usage. Reassess this if cryptography changes.
- Apple Distribution signing certificate and App Store provisioning profile were created manually and imported into the linked Expo project. EAS CLI reported **All credentials are ready to build**; Expo shows both credentials as **Valid**. This is signing readiness, not a completed native build.

## Validation evidence from the previous revision — 2 December

- All 14 isolated mobile API/link tests pass, including the two new customer/transporter delivery visibility cases. The admin Customer Jobs regression suite also passes.
- Website TypeScript and production build pass on Next.js 16.3.8 with an unreachable local placeholder database; no production database or payment credentials used.
- Mobile TypeScript and ESLint pass.
- Online Expo Doctor passes **20/20 checks**, including dependency versions and native peer dependencies. An initial compatibility endpoint proxy timeout was followed by the successful full online Doctor run.
- Android and iOS JavaScript/Hermes bundle exports pass with Expo 58.1.1 / React Native 0.88.1. These are **not installable APK/AAB/IPA files**, compiled native builds, or evidence of real-device behaviour.
- Expo Continuous Native Generation successfully creates both native projects from configuration. Generated projects remain ignored and are not committed.
- Local HTTP checks against the built website confirm all four mobile endpoints return HTTP 503 with no-store and branded fallback copy while disabled.
- No real-account login, device/simulator QA, upload, payment, signing, tester invitation or store submission ran during that validation.

Native bundle exports, native project generation and Expo Doctor above are evidence from the previous revision; current checks are listed separately below.

## Current validation — 3 December

- All 41 checks pass across native API/link tests, shared-session/password-change tests, existing session-recovery and admin-jobs regressions, and the new rate-limit suite.
- The 12 rate-limit checks include migration and SQL execution against temporary isolated PGlite PostgreSQL. Concurrent application calls share one engine; this does not simulate separate database connections or validate deployed database permissions.
- Prisma schema validation, website TypeScript and the full Next.js production build pass with an unreachable local placeholder database. An initial build/schema invocation used the wrong placeholder environment-variable name; the corrected `POSTGRES_PRISMA_URL` invocation passed.
- Mobile TypeScript and Expo ESLint pass. Expo configuration introspection confirms the registered bundle/team and generated encryption flag; EAS submission targets Apple app `6842228159`.
- Expo project linkage passes mobile TypeScript/ESLint and public configuration evaluation; the authenticated CLI confirms the project ID.
- Dependency maintenance changed only the mobile lockfile to resolve `cross-spawn` 7.1.2, `ws` 7.5.14 and `terser` 5.51.4. A clean install, mobile TypeScript/ESLint, Expo Doctor **20/20** and iOS JavaScript bundle export all pass after the update. The audit reports **0 critical, 0 high and 8 moderate** findings, all related to `minimatch` 10.x advisories in build/lint dependencies; no forced upgrade was applied. This export is not a compiled native binary or device QA.
- No compiled/signed iOS build or real-iPhone QA has completed. App Store Connect TestFlight shows **No Builds**.

## Release state and next steps

All four `/api/mobile/*` endpoints remain disabled unless `MOBILE_APP_ENABLED=true`. No production deployment, flag change or migration has been performed in this revision. The protected historical feature preview remains separate from the newly approved QA environment. Its production/shared-preview credentials and data have not been reused for QA.

On 3 December the owner approved the separate `qa.moveamotor.co.uk` plan. Free Supabase organization `ckuslouxqenvgkzjhror` and project `yfgalazccebwspcnprig` were created in London. Its fresh baseline/fixtures were applied through the SQL editor and PostgreSQL 17.12 verified 32 application tables, 33 RLS tables, exact synthetic fixture counts and zero forbidden client grants/non-fixture users/external payment identifiers. Data API remains off. The separate Vercel project `moveamotor-qa` (`prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK`) has Node 24 and preview-only QA flags, origin, project binding and encrypted database URL configured. No Stripe, Resend, Storage credentials or Cron configuration were copied.

The guarded QA backend is now **READY** in Vercel preview deployment `dpl_81zs1rGyj4QhYL6X32rxWEe4ZxaS`, from `feature/iphone-qa` at `b5dab5de3f9d24b3628a2f344591bf2c186f5819`. The QA-only deployment branch removes Cron jobs without changing production's configuration. The QA domain is attached to the isolated branch in Vercel; DNS setup needs a fresh Porkbun sign-in. The executor could not reach the database over native PostgreSQL TCP; SQL-editor success and build success are **not runtime-credential/connectivity verification**. Verify actual login/overview/handoff after connecting the approved hostname. Do not enable the old preview or production to work around this. The full setup/status is in [the test-environment record](native-app-test-environment-plan.md).

QA validation passes: nine server-boundary regressions, all twelve limiter checks, six mobile-origin checks, mobile TypeScript/lint, and website builds with QA on and off. The database baseline/seed pass ten rehearsal checks on both PostgreSQL 17.5 and 19.0. Existing native/session regressions pass. An unrelated refund-suite assertion at `scripts/test-stripe-refunds.cjs:317` fails identically with original service files and remains unchanged. These checks do not replace deployed HTTPS, independent-connection or real-device testing.

Use the iOS `testflight-qa` profile for the approved QA origin and existing remote signing credentials. It extends `production` with store distribution and the explicit QA API origin; `preview` is ad hoc and `development` is simulator-only. An earlier build with the backend unavailable can validate compilation/signing, but cannot establish a functional-app milestone. Upload requires a separate App Store Connect authentication method; no API key has been created for EAS Submit. Complete export-compliance information and verify the built privacy manifests/Apple processing result. Installing a TestFlight build is a testing milestone, not public release.

Real-device checks remain outstanding for native secure storage, login coexistence, expiry/revocation, cross-account isolation, WebView POST/cookie handoff, camera/photo/PDF uploads, location approval/denial, receipts, accessibility and external Stripe/bank returns.

Before public store submission, implement actual account/data deletion and the retention process: the existing closure endpoint soft-deletes the user and revokes sessions but retains data. Complete the in-app/public-web deletion paths, privacy disclosures, store assets, reviewer access and policy review. Push notifications, offline evidence, native evidence capture and universal/app links are not included.

## Earlier test backend discovery — read-only, 3 December

Existing non-production infrastructure is available, but there is no immediately usable native TestFlight API origin. No setting, deployment, database row, migration, domain or access policy was changed during this review; no secret values were requested or printed.

| Component | Observed state |
| --- | --- |
| Native feature preview | Commit `d662490337c25c2bdde8930d2d8dd233e30df6a0`, deployment `dpl_3q5CvE43iYpGK7ZUXYfnWzMn411V`, READY. Stable branch alias: `https://drivedrop-git-feature-native-app-foundation-future-9f39.vercel.app`. |
| Preview database/storage | Supabase `yozbuuvebzxitoqrvyer`, ACTIVE_HEALTHY, distinct from Production `srqhjgrhgyyfdaxckjum`. Vercel has separate production and preview DB/storage credential entries; the native branch inherits the general preview entries. This confirms documented configuration and metadata, not a fresh runtime credential-identity check. |
| Existing preview data | Shared historical QA environment with existing users, bookings and transport jobs. Only the default Supabase branch exists. Preserve these records, including earlier financial audit fixtures; this is not an empty disposable database. |
| Required schema | A read-only comparison found all current Prisma tables/fields except `MobileLoginRateLimit`. The new limiter migration is absent. This comparison does not certify every constraint, index or database function. |
| Migration history | The hosted preview uses Supabase migration history and has **no `public._prisma_migrations` table**. Do not run blanket `prisma migrate deploy`, `db push`, reset or old migration scripts against it. |
| Mobile activation | `MOBILE_APP_ENABLED` is absent from project environment metadata, including native-branch overrides. Native endpoints remain disabled. |
| Deployment protection | Vercel Authentication is enabled for `all_except_custom_domains`. An unauthenticated GET to the native preview `/api/health` returns HTTP 302 to `https://vercel.com`. The current native fetch client cannot complete that sign-in. |
| Stripe sandbox | Existing restricted sandbox key, Checkout origin, webhook credentials and Connect settings are scoped to `feature/ui-polish`, not `feature/native-app-foundation`. Their existence does not configure payment testing on the native branch. |
| Email side effects | A general preview `RESEND_API_KEY` entry exists, and current code enables transactional notifications in preview. `TRANSACTIONAL_EMAILS_ENABLED=false` alone does not disable preview email. Use controlled test recipients and explicitly isolate email before broader QA. |

The exact future database change for this existing preview is to apply **only** the contents of [`prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql`](../prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql) as a named Supabase migration, `mobile_login_rate_limits`, targeting `yozbuuvebzxitoqrvyer`. Keep the SQL's RLS and role revocations. Verify table existence, permissions and limiter behaviour before enabling the native branch. This is an unapplied release instruction, not approval to execute it.

No existing custom domain is assigned to a test branch. `moveamotor.co.uk` serves production; `www.moveamotor.co.uk`, `moveamotor.uk` and `www.moveamotor.uk` redirect there. `drivedrop-pink.vercel.app` is also unassigned to a test branch. Do not repoint any of these production domains for QA.

This earlier comparison led to the owner's approval of the separate Free QA environment described above. Exposure of the old shared preview remains unapproved: do not attach an exempt custom domain to that project as a workaround. Never embed a Vercel protection-bypass credential in the app or an `EXPO_PUBLIC_*` setting. The isolated QA domain is approved to be internet/app reachable with account data behind login; its DNS attachment and functional checks remain pending. Full Stripe testing needs a later explicitly scoped sandbox configuration and verified callbacks/recovery.

## Observed owner setup — 3 December

| Service | Observed state |
| --- | --- |
| Apple Developer | Active Individual membership, team `HHGKQJ99T2`; bundle ID `uk.co.moveamotor.app` registered. Apple Distribution certificate and App Store profile `MoveAMotor App Store 2026` created manually on 3 December. The profile expires `2027-12-03T01:56:01Z`. |
| App Store Connect | Owner explicitly authorised acceptance of the separate terms, which were accepted. MoveAMotor iOS app record created: Apple ID `6842228159`, SKU `moveamotor-ios`, English (UK). TestFlight: **No Builds**. |
| Expo | Organisation `moveamotor`, project `@moveamotor/moveamotor`, ID `f50fe2e1-7fe3-4c4c-86a8-cb7a85338e3c`. Project linkage verified. EAS CLI 27.11.0 imported the iOS signing credentials and reported **All credentials are ready to build**. Expo shows the distribution certificate and provisioning profile as **Valid**. No build or upload has run. |
| Google Play | Account created; identity verified. Android-device and phone verification pending; owner deferred this while continuing with iPhone. |

No new enrollment recommendation is implied by these observations. Current build commands and primary documentation links are in `mobile/README.md`.

## Completed signing workflow and maintenance

A temporary Codespace generated the CSR used in the Apple Developer portal. The resulting distribution certificate was packaged locally as a P12, then imported with the App Store profile through EAS CLI 27.11.0's `credentials.json` workflow. This succeeded without Apple login through EAS. Reuse the remote credentials for future builds; check bundle/team, entitlements and validity before renewal. The profile expiry is 3 December 2027. Push notification credentials are not required by this revision.

All temporary private-key, P12, password and local `credentials.json` files were removed from the Codespace, and EAS was logged out there. Shutdown is confirmed: the Codespace page displays **Codespace is stopped** and a **Restart codespace** button.

Signing readiness does not include an IPA, TestFlight upload or EAS Submit authorisation. A separate App Store Connect authentication method is still needed for upload; no broad API key was created. The backend release gates and real-device limitations above remain in force.
