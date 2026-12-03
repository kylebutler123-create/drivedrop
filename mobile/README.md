# MoveAMotor iPhone and Android app — development foundation

**Status checked 3 December 2026: iOS signing credentials configured and validated in Expo; no IPA built or TestFlight build uploaded.** The immediate milestone is an internal iPhone TestFlight build. Apple and Google account setup has progressed; the app is not published. The observed account state is recorded below.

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

Website and native login now share a bounded session store: a new login preserves the four newest sessions and adds the new one, with serializable transactions and conflict retries. Changing a password revokes the user's other sessions while retaining the authenticated session making the change. These changes are deployed in protected previews, including the isolated QA target below; production deployment and real-device verification remain outstanding.

Native login now uses shared PostgreSQL rate-limit counters and fails closed with HTTP 503 if the limiter cannot be read or updated. **A new migration is required before enabling mobile login:** `prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql` creates `MobileLoginRateLimit`. Earlier notes saying no migration was required are superseded. The website's other existing rate-limit routes are outside this change.

The existing preview Supabase project is `yozbuuvebzxitoqrvyer`, isolated from production but shared with historical QA data. Its tables/fields match current Prisma models except the new limiter, and it has Supabase migration history but **no Prisma migration ledger**. Once the hosted change is authorised, apply **only** the contents of `prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql` as the named Supabase migration `mobile_login_rate_limits` to that preview project. Verify its permissions and behaviour; do not run blanket `prisma migrate deploy`, `db push`, resets or old migrations there.

The native branch's `d662490` preview is READY at `https://drivedrop-git-feature-native-app-foundation-future-9f39.vercel.app`, but the mobile flag is absent and Vercel Authentication redirects unauthenticated API requests to Vercel sign-in. There is no existing custom test domain. The current native client cannot use this protected origin without further authorised access work. Do not change protection, attach an exempt custom domain, repoint production domains or embed bypass secrets to make testing work. Existing Stripe sandbox settings belong to `feature/ui-polish`; preview email credentials are shared and can send real notifications. Detailed findings and the two test-backend options are in [`../docs/native-app-foundation.md`](../docs/native-app-foundation.md#test-backend-discovery--read-only-3-december).

The owner subsequently approved a separate fixture-only site at `https://qa.moveamotor.co.uk`. Its Free Supabase database has a verified baseline (including the limiter) and four fictional accounts. The separate Vercel QA preview is READY from `feature/iphone-qa`; that deployment branch has an empty Cron configuration. The approved domain is attached to the QA branch in Vercel; its DNS needs a fresh registrar sign-in. Actual runtime login/connectivity and handoff remain unverified. Do not change the historical preview or production to work around these gates. Current resource IDs and checks are in [`../docs/native-app-test-environment-plan.md`](../docs/native-app-test-environment-plan.md).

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
| App Store Connect | Separate terms accepted with the owner's explicit authorisation. MoveAMotor iOS app record created: Apple ID `6842228159`, SKU `moveamotor-ios`, primary language English (UK). TestFlight shows **No Builds**. |
| Expo | Organisation `moveamotor`; project `@moveamotor/moveamotor`, ID `f50fe2e1-7fe3-4c4c-86a8-cb7a85338e3c`. Signing credentials imported with EAS CLI 27.11.0; the CLI reported **All credentials are ready to build** and Expo shows both the certificate and provisioning profile as **Valid**. |
| Google Play | Developer account created and identity verified. Android-device and phone verification remain pending; owner deferred this while continuing with iPhone. |

These are observed account states, not recommendations to change enrollment type or repeat verification.

## Next internal iPhone milestone

1. Connect the approved QA hostname to the new isolated preview and verify runtime login, account isolation, rate limiting and WebView handoff. The fresh database is already initialized: do not rerun its baseline/seed or modify the historical preview. Combined validation is recorded in `../docs/native-app-foundation.md`.
2. Build iOS with the `testflight-qa` EAS profile using the existing remote signing credentials. This is store distribution with the explicit QA origin; `preview` is ad hoc and `development` targets the iOS simulator. No compiled IPA has been produced yet.
3. Configure a separate App Store Connect authentication method for upload, then submit the build to app `6842228159`. Signing credentials alone do not authorise EAS Submit; no App Store Connect API key has been created for submission.
4. Complete export-compliance information, inspect the built privacy manifests and Apple processing result, and make the processed build available to the owner's internal TestFlight group. Internal TestFlight testing is separate from public App Store submission.
5. Verify native login, expiry/revocation, secure storage, cross-account isolation and WebView POST/cookie behaviour on the iPhone. No real-device pass is claimed yet.

## Completed Apple signing setup and maintenance

A manual CSR was generated in a temporary Codespace, then used in the Apple Developer portal to create an Apple Distribution certificate and App Store provisioning profile for team `HHGKQJ99T2` and bundle `uk.co.moveamotor.app`. The certificate was packaged locally as a P12 and imported with the profile through EAS CLI 27.11.0's `credentials.json` workflow into `@moveamotor/moveamotor`, without signing in to Apple through EAS. The CLI and Expo dashboard confirmed that both credentials are ready for a build.

Future builds should reuse these remote credentials. Check the registered bundle/team and profile validity when maintaining signing, especially after entitlement changes or before the profile expires on 3 December 2027. Do not regenerate or revoke unrelated certificates. Push notification credentials are not needed for this revision.

The temporary private key, P12, password material and local `credentials.json` were removed from the Codespace, and EAS was logged out there. The Codespace is confirmed stopped: its page displays **Codespace is stopped** and a **Restart codespace** button. No signing secret belongs in chat or the repository.

This completed signing setup did not start an iOS build or upload to TestFlight. Submission will need its own App Store Connect authentication method later; no broad API key was created.

## Remaining before public store submission

- Implement actual account/data deletion. `/api/account/close` currently marks the user `DELETED` and revokes sessions but retains user fields, photos, messages and documents. Complete easily found in-app/public-web deletion paths and a reviewed retention process for booking, transaction and dispute records. Existing closure behaviour is not evidence of compliance.
- Complete native device QA: safe areas, keyboard, text scaling, accessibility, Android back behaviour, account creation, password reset, photo/PDF uploads, camera permissions, proof-of-delivery location permission and denial, receipt download/sharing and external links.
- Verify Stripe Checkout/Connect and bank-authentication returns using the appropriate non-production environment. Browser dismissal is not proof of payment. Do not create dummy real-card charges or repeat completed financial recovery tests; the first genuine live booking remains the separate live-flow verification opportunity.
- Review app utility, privacy disclosures, App Privacy/Data Safety forms, age rating, reviewer access, screenshots from actual builds and store metadata. Native navigation and summaries do not guarantee approval. Push notifications, offline delivery reports, native evidence capture and universal/app links are **not implemented**.
- Complete the remaining Google verification and required testing, then submit signed builds for store review. No signed build, tester invitation or store-review submission has been completed.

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
