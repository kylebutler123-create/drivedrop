# MoveAMotor iPhone and Android app — development foundation

**Status checked 3 December 2026: Apple TestFlight shows 0.1.0 (1), Ready to Test; the owner has been invited to the internal group.** The isolated QA backend has passed 51 HTTPS smoke checks, the bounded account-rate-limit check and 13 password-change checks. Invitation acceptance, iPhone installation and device tests remain pending; the app is not publicly released. The observed account state is recorded below.

This is an Expo SDK 58 / React Native 0.88 application. Expo Router provides native navigation. The existing MoveAMotor web product remains the source of truth for bookings, payments, verification, evidence and messages.

## Implemented

- Native welcome, email/password sign-in, home, activity, account and delivery-summary screens for customers and transporters. Administrators continue using the website; native administrator login is intentionally unavailable.
- The existing marketplace pin icon at 1024px, MoveAMotor display name, and canonical `https://moveamotor.co.uk` origin.
- Customer/transporter sessions stored in device SecureStore, scoped to the configured server origin. No passwords, address lists, messages or payment data are persisted in local application storage.
- Separate Quotes and Messages actions, UK-localised collection dates, native delivery summaries and explicit directions actions opening the phone's mapping service. Addresses are shared with that service only when the user taps Directions.
- Read-only overview API returns the current user's active deliveries and recent notifications. Customer deliveries awaiting confirmation remain active; unpaid bookings are excluded from both roles, and delivered transporter bookings remain in completed history. It selects only required fields and reuses role-specific notification redaction. It does not expose payment-provider identifiers or the other party's financial totals.
- Controlled web screens reuse existing marketplace flows. Their session handoff uses an HTTPS POST body, not a URL, localStorage or injected JavaScript. Cross-site browser requests and unauthorised destinations are refused. Retrying a failed screen repeats the handoff into the fresh, private WebView.
- Registration, password-reset and public information links use the configured API origin, keeping reviewed preview accounts separate from production accounts.
- Stripe destinations open the system browser rather than exposing the native authentication token to third parties. Payment and payout outcomes remain server-authoritative.
- Separate iOS/Android build profiles. Apple has registered bundle identifier `uk.co.moveamotor.app`; the Android package uses the same identifier in configuration.

## Backend release control

All four `/api/mobile/*` endpoints are **disabled unless `MOBILE_APP_ENABLED=true`**. No production deployment, flag change or database migration has been performed for this revision. The existing Session table stores hashed native tokens with a 14-day expiry.

Website and native login now share a bounded session store: a new login preserves the four newest sessions and adds the new one, with serializable transactions and conflict retries. Changing a password revokes the user's other sessions while retaining the authenticated session making the change. These changes are deployed in previews and the isolated QA target below; production deployment and real-device verification remain outstanding.

Native login now uses shared PostgreSQL rate-limit counters and fails closed with HTTP 503 if the limiter cannot be read or updated. **A new migration is required before enabling mobile login:** `prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql` creates `MobileLoginRateLimit`. Earlier notes saying no migration was required are superseded. The website's other existing rate-limit routes are outside this change.

The existing preview Supabase project is `yozbuuvebzxitoqrvyer`, isolated from production but shared with historical QA data. Its tables/fields match current Prisma models except the new limiter, and it has Supabase migration history but **no Prisma migration ledger**. Once the hosted change is authorised, apply **only** the contents of `prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql` as the named Supabase migration `mobile_login_rate_limits` to that preview project. Verify its permissions and behaviour; do not run blanket `prisma migrate deploy`, `db push`, resets or old migrations there.

The historical native branch preview at `https://drivedrop-git-feature-native-app-foundation-future-9f39.vercel.app` remains protected: unauthenticated API requests redirect to Vercel sign-in and its mobile flag is absent. No custom test domain existed at the initial discovery checkpoint. Do not change that preview's protection, attach an exempt domain to it, repoint production domains or embed bypass secrets to make testing work. Existing Stripe sandbox settings belong to `feature/ui-polish`; preview email credentials are shared and can send real notifications. Detailed findings are in [`../docs/native-app-foundation.md`](../docs/native-app-foundation.md#earlier-test-backend-discovery--read-only-3-december).

The owner subsequently approved the separate fixture-only site at **https://qa.moveamotor.co.uk**, now online with DNS/TLS and a public-access override limited to that custom domain. QA Vercel aliases and the historical preview still require Vercel sign-in. The Free QA database has a verified baseline (including the limiter) and four fictional accounts; the QA branch has no Cron jobs. Deployment `dpl_2qEjt5Kn4xNHNeFkivRvxXZNt3ct` is READY, reporting version `aff3aac1d4e2`. Database health, Customer A browser login and [51/51 HTTPS smoke checks](../docs/evidence/moveamotor-iphone-qa-https-2026-12-03.json) passed. These cover all four native logins, expected active counts 2/1/1/1, scoped reads, secure same-origin POST handoff, session coexistence/logout and unsupported-route denials. A separate [ten-request account-limit check](../docs/evidence/moveamotor-iphone-qa-rate-limit-2026-12-03.json) verified eight invalid-account 401 responses, then 429 with `Retry-After: 872`, while a different account still received 401; no fixture account was used or locked out. The [13/13 password-change checks](../docs/evidence/moveamotor-iphone-qa-password-change-2026-12-03.json) verified Customer B rotation/restoration, current website-session preservation and controlled other-session revocation. The original fixture password was restored and test sessions cleaned up. Hosted limiter-storage failure, IP/window boundaries, independent-connection concurrency and device checks remain unverified. Strict database TLS uses the bundled public Supabase CA. Current resource IDs and checks are in [`../docs/native-app-test-environment-plan.md`](../docs/native-app-test-environment-plan.md).

The `testflight-qa` EAS profile uses store distribution, the exact QA origin and separate session storage. QA screens label test data and hide new-request/payment/payout/signup/reset actions. Server-side QA guards permit reviewed reads and session/password operations only, reject other mutations/Server Actions, and disable email, Stripe and Storage services. No payment, email or upload functionality is claimed for this first test phase.

## Local checks

Dependency maintenance on 3 December updated only the mobile lockfile to `cross-spawn` 7.1.2, `ws` 7.5.14 and `terser` 5.51.4. A clean install, mobile TypeScript/ESLint, Expo Doctor **20/20** and iOS JavaScript bundle export all pass. The audit reports **0 critical, 0 high and 8 moderate** findings, all related to `minimatch` 10.x advisories in build/lint dependencies. No forced upgrade was applied. These checks do not produce a native binary or establish real-device behaviour.

From the repository root:

```sh
node --test scripts/test-mobile-app.cjs scripts/test-mobile-link-origins.cjs scripts/test-session-coexistence.cjs scripts/test-session-recovery.cjs scripts/test-admin-jobs.cjs
node --test scripts/test-mobile-rate-limit.cjs
npm run typecheck
```

From `mobile/`:

```sh
npm ci
npm run check
npx expo install --check
npx expo export --platform ios --output-dir dist/ios
npx expo export --platform android --output-dir dist/android
```

Copy `.env.example` to a local env file and set `EXPO_PUBLIC_API_ORIGIN` to a reviewed HTTPS MoveAMotor preview for pre-release testing. Set the same public value in the selected cloud-build environment. It is a public origin, not a credential. Never put keys or tokens in `EXPO_PUBLIC_*`. Token storage and public account links use that origin. Existing preview deployment protection must be handled through authorised access, not disabled to make the app work.

Native projects are generated by Expo Continuous Native Generation; do not hand-edit `ios/` or `android/`. Native compilation/signing requires the owner's Expo project and store credentials or the relevant native SDK environment. JavaScript bundle exports are not installable IPA/APK/AAB files and are not proof of device behaviour.

## Observed owner setup — 3 December 2026

| Service | Observed state |
| --- | --- |
| Apple Developer | Active Individual membership; team `HHGKQJ99T2`. Bundle ID `uk.co.moveamotor.app` registered. Apple Distribution certificate and App Store provisioning profile created manually on 3 December. Profile `MoveAMotor App Store 2026` expires `2027-12-03T01:56:01Z`. |
| App Store Connect | Separate terms and API agreement accepted with the owner's explicit authorisation; API access approved. MoveAMotor app ID `6842228159`, SKU `moveamotor-ios`, English (UK). Developer team key **MoveAMotor Expo Upload** saved in Expo. TestFlight shows **0.1.0 (1), Ready to Test**, uploaded 03:46 UTC, expiry displayed as 90 days. Internal group **MoveAMotor Owner Testing** has one build, one internal owner tester and automatic distribution off. Owner status: **Invited, Dec 3, 2026**; no devices/sessions yet. |
| Expo | Organisation `moveamotor`; project `@moveamotor/moveamotor`, ID `f50fe2e1-7fe3-4c4c-86a8-cb7a85338e3c`. Signing credentials imported with EAS CLI 27.11.0; both are **Valid**. Store-distribution QA build [`6031a953-d555-4403-a34e-953376d0b344`](https://expo.dev/accounts/moveamotor/projects/moveamotor/builds/6031a953-d555-4403-a34e-953376d0b344) **FINISHED** at 03:32:20.776 UTC without error and has a signed IPA artifact, version `0.1.0` / build `1`, source `5ebf451`. |
| Google Play | Developer account created and identity verified. Android-device and phone verification remain pending; owner deferred this while continuing with iPhone. |

These are observed account states, not recommendations to change enrollment type or repeat verification.

## Next internal iPhone milestone

1. Use the online QA hostname and its completed HTTPS, account-limit and 13-check password rotation/restoration runs as the backend checkpoint. Track the remaining hosted limiter/concurrency cases separately from real-device verification. The database is already initialized: do not rerun its baseline/seed or modify the historical preview. Exact coverage and gaps are recorded in `../docs/native-app-foundation.md`.
2. The existing `testflight-qa` build has been uploaded through [successful EAS submission `e4064ac3-c760-4c90-a8a9-444b9011227b`](https://expo.dev/accounts/moveamotor/projects/moveamotor/submissions/e4064ac3-c760-4c90-a8a9-444b9011227b), using `--no-auto-testflight-setup`, and Apple processing is complete. IPA inspection confirms the bundle/version/build, minimum iOS **16.4**, App Store profile, explicit QA origin and QA labels; no production-origin strings were found. Eleven privacy manifests are present but have not had a complete review.
3. The owner completed the local import of the approved App Store Connect Developer team key; Expo confirmed it saved at 03:44 UTC. Key name: **MoveAMotor Expo Upload**; key ID `4WKTY68P6H`; issuer `5cffa9ec-cb13-44f0-aec3-585816ce29d5`. The private key has not entered the executor, chat or repository. Reuse this saved credential for authorised future uploads.
4. **0.1.0 (1)** is **Ready to Test** and assigned to **MoveAMotor Owner Testing** (`d390b06d-bf45-40e6-870c-929b4a78d352`); Apple build ID `45fc2d07-f09f-4c34-aaf7-3851eea315cf`. The group has one build, one internal owner tester and automatic distribution off. The owner explicitly approved the email invitation; Apple confirmed one tester added and status **Invited, Dec 3, 2026**. What to Test is saved: use the fictional data/supplied login to check sign-in, dashboard, activity, delivery, message reads, account, navigation and sign-out; creation, message sending, payments, payouts, registration, email and uploads are unavailable. Internal TestFlight testing is separate from public App Store submission.
5. Accept the invitation and install the QA build on the owner's iPhone, then verify native login, expiry/revocation, secure storage, cross-account isolation and WebView POST/cookie behaviour. Apple has no recorded sessions/devices yet; no installation or real-device pass is claimed.

## Completed Apple signing setup and maintenance

A manual CSR was generated in a temporary Codespace, then used in the Apple Developer portal to create an Apple Distribution certificate and App Store provisioning profile for team `HHGKQJ99T2` and bundle `uk.co.moveamotor.app`. The certificate was packaged locally as a P12 and imported with the profile through EAS CLI 27.11.0's `credentials.json` workflow into `@moveamotor/moveamotor`, without signing in to Apple through EAS. The CLI and Expo dashboard confirmed that both credentials are ready for a build.

Future builds should reuse these remote credentials. Check the registered bundle/team and profile validity when maintaining signing, especially after entitlement changes or before the profile expires on 3 December 2027. Do not regenerate or revoke unrelated certificates. Push notification credentials are not needed for this revision.

The temporary private key, P12, password material and local `credentials.json` were removed from the Codespace, and EAS was logged out there. The Codespace is confirmed stopped: its page displays **Codespace is stopped** and a **Restart codespace** button. No signing secret belongs in chat or the repository.

The signing setup was followed by the successful QA build, Apple upload/processing, internal build assignment and explicitly approved owner invitation recorded above. The owner imported the approved App Store Connect Developer team upload key into Expo. Invitation acceptance, installation and device tests remain pending.

## Remaining before public store submission

- Implement actual account/data deletion. `/api/account/close` currently marks the user `DELETED` and revokes sessions but retains user fields, photos, messages and documents. Complete easily found in-app/public-web deletion paths and a reviewed retention process for booking, transaction and dispute records. Existing closure behaviour is not evidence of compliance.
- Complete native device QA: safe areas, keyboard, text scaling, accessibility, Android back behaviour, account creation, password reset, photo/PDF uploads, camera permissions, proof-of-delivery location permission and denial, receipt download/sharing and external links.
- Verify Stripe Checkout/Connect and bank-authentication returns using the appropriate non-production environment. Browser dismissal is not proof of payment. Do not create dummy real-card charges or repeat completed financial recovery tests; the first genuine live booking remains the separate live-flow verification opportunity.
- Review app utility, privacy disclosures, App Privacy/Data Safety forms, age rating, reviewer access, screenshots from actual builds and store metadata. Native navigation and summaries do not guarantee approval. Push notifications, offline delivery reports, native evidence capture and universal/app links are **not implemented**.
- Complete the remaining Google verification and required testing, then submit signed builds for store review. The first iOS signed build and owner-only TestFlight invitation are complete; no public store-review submission has occurred.

## Primary references

Expo SDK 58, TestFlight, SecureStore and privacy-manifest documentation checked 3 December 2026. Recheck store policies when preparing public submission.

- https://developer.apple.com/programs/enroll/
- https://developer.apple.com/app-store/review/guidelines/ (4.2, 5.1.1(v), physical services)
- https://developer.apple.com/help/app-store-connect/create-an-app-record/set-your-developer-name
- https://support.google.com/googleplay/android-developer/answer/6112435
- https://support.google.com/googleplay/android-developer/answer/13634885
- https://support.google.com/googleplay/android-developer/answer/13628312
- https://support.google.com/googleplay/android-developer/answer/14151465
- https://support.google.com/googleplay/android-developer/answer/10144311
- https://docs.expo.dev/versions/v58.0.0/
- https://docs.expo.dev/router/installation/
- https://docs.expo.dev/versions/v58.0.0/sdk/securestore/
- https://docs.expo.dev/versions/v58.0.0/sdk/webbrowser/
- https://docs.expo.dev/submit/testflight/
- https://docs.expo.dev/guides/apple-privacy/

Validation results are recorded in `../docs/native-app-foundation.md`.
