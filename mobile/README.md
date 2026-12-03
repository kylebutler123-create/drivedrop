# MoveAMotor iPhone and Android app — development foundation

**Status checked 3 December 2026: not published or signed; no TestFlight build uploaded.** The immediate milestone is an internal iPhone TestFlight build. Apple and Google account setup has progressed; the observed account state is recorded below.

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

Website and native login now share a bounded session store: a new login preserves the four newest sessions and adds the new one, with serializable transactions and conflict retries. Changing a password revokes the user's other sessions while retaining the authenticated session making the change. These changes are prepared in source; deployment and real-device verification remain outstanding.

Native login now uses shared PostgreSQL rate-limit counters and fails closed with HTTP 503 if the limiter cannot be read or updated. **A new migration is required before enabling mobile login:** `prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql` creates `MobileLoginRateLimit`. Earlier notes saying no migration was required are superseded. The website's other existing rate-limit routes are outside this change.

Review and validate the migration in the chosen test environment, deploy the backend, then enable the mobile flag there before device testing. Do not enable production until the shared limiter, authentication and handoff are verified. The app defaults to production, so a build needs an explicitly chosen, working API environment.

## Local checks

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
| Apple Developer | Active Individual membership; team `HHGKQJ99T2`. Bundle ID `uk.co.moveamotor.app` registered. |
| App Store Connect | Separate terms accepted with the owner's explicit authorisation. MoveAMotor iOS app record created: Apple ID `6842228159`, SKU `moveamotor-ios`, primary language English (UK). TestFlight shows **No Builds**. |
| Expo | Owner answered no/not sure about having an account. Local EAS CLI is not logged in; no Expo project linkage or signing setup completed. |
| Google Play | Developer account created and identity verified. Android-device and phone verification remain pending; owner deferred this while continuing with iPhone. |

These are observed account states, not recommendations to change enrollment type or repeat verification.

## Next internal iPhone milestone

1. Sign in to the owner's Expo account, link the project, and complete Apple signing for the registered bundle ID and team.
2. Apply the tested limiter migration to the selected test backend and configure a working API origin for the build. Combined local validation is recorded in `../docs/native-app-foundation.md`.
3. Use the `production` EAS profile for the iOS build and submit it to App Store Connect app `6842228159`. TestFlight requires store distribution; the `preview` profile is ad hoc and `development` targets the iOS simulator.
4. Complete export-compliance information, inspect the built privacy manifests and Apple processing result, and make the processed build available to the owner's internal TestFlight group. Internal TestFlight testing is separate from public App Store submission.
5. Verify native login, expiry/revocation, secure storage, cross-account isolation and WebView POST/cookie behaviour on the iPhone. No real-device pass is claimed yet.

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
