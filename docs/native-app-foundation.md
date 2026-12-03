# MoveAMotor iPhone and Android preparation — 3 December 2026

## Interface correction

The owner rejected the separate native interface in build 1. The active app now renders the existing mobile website in one persistent WebView, using its own login, role pages, cards, menus and bottom navigation. Native welcome/login/dashboard/activity/account/delivery screens and the native session provider were removed. The production website source tree was verified as `c89ce518c00ce56f112247585fa9d8ca97312562`; the website UI has not been redesigned. See `mobile/README.md` for the current architecture and replacement-build checkpoint.

The following records describe the earlier build-1/backend setup; successful build-1 checks do not certify the replacement on an iPhone.

## Earlier build-1 checkpoint

The first signed iOS QA build has completed Apple processing and appears in TestFlight as **0.1.0 (1) — Ready to Test**. It is assigned to **MoveAMotor Owner Testing**, and the owner was invited after explicit approval. The isolated QA backend is online. Invitation acceptance, iPhone installation and device tests remain pending; the app is not publicly released. Google device/phone verification remains pending.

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
- Deployed QA HTTPS smoke tests passed **51/51**, with zero failures, from 03:23:51 to 03:26:59 against `aff3aac1d4e2`. The [sanitized evidence](evidence/moveamotor-iphone-qa-https-2026-12-03.json) contains checks/statuses/counts, with no credentials, session values or private response bodies. All four fixture native logins returned the expected active counts (customers A/B: 2/1; transporters A/B: 1/1). Owned reads passed and cross-pair messages were denied with 403. POST handoff stayed on the QA origin and set a secure cookie; website/native sessions coexisted, and logout revoked the intended session/token without affecting the other account. Guarded mutation, registration, email, payment, storage, cron and page-POST routes returned 403. A rejected password change left both current web and native sessions valid. Runner-created tokens were revoked; the owner's separate browser session was retained.
- A separate [bounded hosted limiter check](evidence/moveamotor-iphone-qa-rate-limit-2026-12-03.json) passed from 03:30:07 to 03:30:44 using exactly ten requests and unique nonexistent example accounts. Attempts 1–8 returned 401; attempt 9 returned 429 with `Retry-After: 872`; a different nonexistent account immediately returned 401. No fixture credentials or counter resets were used, so fixture accounts were not locked out. This verifies the account limit and invalid-account response, not the IP-limit boundary or window reset.
- The separate [hosted password-change report](evidence/moveamotor-iphone-qa-password-change-2026-12-03.json) passed **13/13 checks** from 03:50:35 to 03:51:44 using only synthetic Customer B. A successful password rotation preserved the current website cookie/session and revoked the controlled other native session; the temporary password authenticated the correct account. The original fixture password was then restored through the same current session, revoking the newly created native session. The restored password worked and returned only Customer B's delivery. All controlled sessions were logged out after verification; the original fixture credentials remain valid. The report contains no password or session values.
- Hosted limiter-storage failure, independent database-connection concurrency and native-device WebView behaviour remain unverified. Local tests cover several of these cases, but are not hosted/device evidence.
- EAS build [`6031a953-d555-4403-a34e-953376d0b344`](https://expo.dev/accounts/moveamotor/projects/moveamotor/builds/6031a953-d555-4403-a34e-953376d0b344) **FINISHED successfully** at **03:32:20.776 UTC**, with no error and an IPA artifact URL. It was accepted at 03:28:15 UTC using `testflight-qa`, STORE distribution, a physical iOS device target, version `0.1.0`, build `1`, source `5ebf451`. This result verifies native compilation/signing; the subsequent verified Apple processing is recorded below. Real-device tests remain pending.
- Inspection of the actual **15,738,677-byte IPA** confirmed bundle `uk.co.moveamotor.app`, version `0.1.0`, build `1`, minimum iOS **16.4**, and non-exempt encryption false. Embedded profile `fcfc6de2-b0d7-4cfe-9c51-141bdb01aa57` matches team `HHGKQJ99T2`, expires `2027-12-03T01:56:01Z`, and has App Store distribution indicators (`get-task-allow=false`, `beta-reports-active=true`, no ad hoc device list). The Hermes bundle contains the QA origin and QA labels, with zero production-origin strings found. Eleven privacy manifests are present; this is an inventory, not a complete privacy review.
- Expo confirmed the owner-imported App Store Connect key `4WKTY68P6H` saved at **03:44 UTC**. EAS submission [`e4064ac3-c760-4c90-a8a9-444b9011227b`](https://expo.dev/accounts/moveamotor/projects/moveamotor/submissions/e4064ac3-c760-4c90-a8a9-444b9011227b) successfully uploaded the existing signed build using `--no-auto-testflight-setup`, with Apple upload time **03:46 UTC**. Apple processing subsequently completed: **0.1.0 (1), Ready to Test**, Apple build ID `45fc2d07-f09f-4c34-aaf7-3851eea315cf`, displayed expiry 90 days. This does not establish installation or device behaviour.
- Internal group **MoveAMotor Owner Testing** (`d390b06d-bf45-40e6-870c-929b4a78d352`) contains **one build and one internal tester**, with automatic distribution **OFF**. After the owner explicitly approved the email invitation, Add was clicked and Apple confirmed **1 tester has been added**; the sole owner account shows **Invited, Dec 3, 2026**. No sessions or devices are recorded yet. Saved What to Test instructions identify the fictional data and supplied login, cover sign-in/dashboard/activity/delivery/message reads/account/navigation/sign-out, and state that creation, message sending, payments, payouts, registration, email and uploads are unavailable.

## Release state and next steps

All four `/api/mobile/*` endpoints remain disabled unless `MOBILE_APP_ENABLED=true`. No production deployment, flag change or migration has been performed in this revision. The protected historical feature preview remains separate from the newly approved QA environment. Its production/shared-preview credentials and data have not been reused for QA.

On 3 December the owner approved the separate `qa.moveamotor.co.uk` plan. Free Supabase organization `ckuslouxqenvgkzjhror` and project `yfgalazccebwspcnprig` were created in London. Its fresh baseline/fixtures were applied through the SQL editor and PostgreSQL 17.12 verified 32 application tables, 33 RLS tables, exact synthetic fixture counts and zero forbidden client grants/non-fixture users/external payment identifiers. Data API remains off. The separate Vercel project `moveamotor-qa` (`prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK`) has Node 24 and preview-only QA flags, origin, project binding and encrypted database URL configured. No Stripe, Resend, Storage credentials or Cron configuration were copied.

The guarded QA backend is **READY** at **https://qa.moveamotor.co.uk**, served by deployment `dpl_2qEjt5Kn4xNHNeFkivRvxXZNt3ct` from `feature/iphone-qa`, runtime version `aff3aac1d4e2`. The QA-only branch has no Cron jobs. Porkbun DNS and an automatically renewing TLS certificate are configured. A public-access override applies only to this approved custom-domain alias; the QA Vercel aliases and historical native preview still redirect to Vercel sign-in. Production remains untouched.

Deployed `/api/health` returned HTTP 200 with `ok=true` at 03:23:42 on 3 December. Customer A browser login succeeded, displaying one quote request and only the two expected deliveries (`active-a`, `awaiting-a`) with the fictional-data notice. The 51-check HTTPS run above subsequently verified all four native logins, account-scoped reads, POST handoff, session logout and QA denials; separate hosted checks verified the account limiter and successful password rotation/restoration. The login response has no-index/no-store controls. An initial database certificate-chain error was resolved with the bundled public Supabase CA and deployment tracing, retaining strict TLS validation. These deployed checks verify the Vercel database connection despite the executor's earlier unreachable PostgreSQL TCP probe. The remaining limiter failure/concurrency cases and device checks are not claimed. The full setup/status is in [the test-environment record](native-app-test-environment-plan.md).

QA validation passes: nine server-boundary regressions, all twelve limiter checks, six mobile-origin checks, mobile TypeScript/lint, and website builds with QA on and off. The database baseline/seed pass ten rehearsal checks on both PostgreSQL 17.5 and 19.0. Existing native/session regressions pass. An unrelated refund-suite assertion at `scripts/test-stripe-refunds.cjs:317` fails identically with original service files and remains unchanged. These checks do not replace deployed HTTPS, independent-connection or real-device testing.

The first iOS `testflight-qa` EAS job **FINISHED**, its signed IPA was uploaded, and Apple processing completed with **Ready to Test** status. It uses the approved QA origin and existing remote signing credentials, with store distribution; `preview` is ad hoc and `development` is simulator-only. After explicitly approving Apple's API agreement and a Developer-role team key, the owner imported **MoveAMotor Expo Upload** into Expo; the saved key was verified before submission. No private key entered the executor, chat or repository. The build is assigned to the owner-only internal group, What to Test is saved, and the explicitly approved owner invitation has been sent. Automatic distribution remains off. Invitation acceptance, installation and device checks remain pending. Installing a TestFlight build is a testing milestone, not public release.

Real-device checks remain outstanding for native secure storage, login coexistence, expiry/revocation, cross-account isolation, WebView POST/cookie handoff, camera/photo/PDF uploads, location approval/denial, receipts, accessibility and external Stripe/bank returns.

Before public store submission, implement actual account/data deletion and the retention process: the existing closure endpoint soft-deletes the user and revokes sessions but retains data. Complete the in-app/public-web deletion paths, privacy disclosures, store assets, reviewer access and policy review. Push notifications, offline evidence, native evidence capture and universal/app links are not included.

## Earlier test backend discovery — read-only, 3 December

At the earlier read-only checkpoint, existing non-production infrastructure was available but no native TestFlight API origin was immediately usable. No setting, deployment, database row, migration, domain or access policy was changed during that review; no secret values were requested or printed. The later approved isolated QA setup is recorded above.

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

At that discovery checkpoint, no custom domain was assigned to a test branch. `moveamotor.co.uk` serves production; `www.moveamotor.co.uk`, `moveamotor.uk` and `www.moveamotor.uk` redirect there. `drivedrop-pink.vercel.app` was also unassigned to a test branch. Do not repoint any of these production domains for QA.

This earlier comparison led to the owner's approval of the separate Free QA environment described above. Exposure of the old shared preview remains unapproved: do not attach an exempt custom domain to that project as a workaround. Never embed a Vercel protection-bypass credential in the app or an `EXPO_PUBLIC_*` setting. The isolated QA domain is now internet/app reachable with account data behind login; DNS/TLS, health, Customer A browser login and the 51-check HTTPS smoke run are verified. Remaining hosted edge cases and device checks are listed above. Stripe testing needs a later explicitly scoped sandbox configuration and verified callbacks/recovery.

## Observed owner setup — 3 December

| Service | Observed state |
| --- | --- |
| Apple Developer | Active Individual membership, team `HHGKQJ99T2`; bundle ID `uk.co.moveamotor.app` registered. Apple Distribution certificate and App Store profile `MoveAMotor App Store 2026` created manually on 3 December. The profile expires `2027-12-03T01:56:01Z`. |
| App Store Connect | Owner explicitly authorised the separate terms and API agreement; both accepted. MoveAMotor app ID `6842228159`, SKU `moveamotor-ios`, English (UK). API access approved; Developer-role team key **MoveAMotor Expo Upload** saved in Expo. TestFlight: **0.1.0 (1), Ready to Test**, uploaded 03:46 UTC, expiry displayed as 90 days. Internal group **MoveAMotor Owner Testing** has one build, one internal owner tester and automatic distribution off. Owner status: **Invited, Dec 3, 2026**; no devices/sessions yet. |
| Expo | Organisation `moveamotor`, project `@moveamotor/moveamotor`, ID `f50fe2e1-7fe3-4c4c-86a8-cb7a85338e3c`. Project linkage verified. EAS CLI 27.11.0 imported the iOS signing credentials; Expo shows both as **Valid**. First store-distribution QA build `6031a953-d555-4403-a34e-953376d0b344` **FINISHED** at 03:32:20.776 UTC, version `0.1.0` / build `1`. EAS submission `e4064ac3-c760-4c90-a8a9-444b9011227b` uploaded it successfully to Apple. |
| Google Play | Account created; identity verified. Android-device and phone verification pending; owner deferred this while continuing with iPhone. |

No new enrollment recommendation is implied by these observations. Current build commands and primary documentation links are in `mobile/README.md`.

## Completed signing workflow and maintenance

A temporary Codespace generated the CSR used in the Apple Developer portal. The resulting distribution certificate was packaged locally as a P12, then imported with the App Store profile through EAS CLI 27.11.0's `credentials.json` workflow. This succeeded without Apple login through EAS. Reuse the remote credentials for future builds; check bundle/team, entitlements and validity before renewal. The profile expiry is 3 December 2027. Push notification credentials are not required by this revision.

All temporary private-key, P12, password and local `credentials.json` files were removed from the Codespace, and EAS was logged out there. Shutdown is confirmed: the Codespace page displays **Codespace is stopped** and a **Restart codespace** button.

Signing setup has produced the first signed IPA and the subsequently approved App Store Connect Developer team key is saved in Expo. EAS upload, Apple processing, internal build assignment and the explicitly approved owner invitation are complete. Current identifiers and installation/device-check next steps are recorded in [`mobile/README.md`](../mobile/README.md#next-internal-iphone-milestone). The backend release gates and real-device limitations above remain in force.
