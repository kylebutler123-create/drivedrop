# MoveAMotor iPhone and Android preparation — 3 December 2026

The immediate milestone is an internal iPhone TestFlight build. Apple and Google developer accounts now exist; Apple setup has reached an App Store Connect app record, while Google device/phone verification remains pending. The app is not signed, uploaded or published.

## Existing foundation

- Renamed the native app and all app-facing copy to MoveAMotor. Production links and the default API origin use `https://moveamotor.co.uk`; existing reviewed Vercel preview origins remain supported.
- Set the iOS/Android identifier to `uk.co.moveamotor.app`, Expo slug and URL scheme to `moveamotor`, and native platforms to iOS/Android. Apple has now registered the bundle identifier; Expo project linkage is still outstanding.
- Reused the marketplace pin icon. Upgraded compatible Expo SDK 58 packages and added the required native `expo-font` dependency for tab icons.
- Preserved native customer/transporter sign-in, overview, activity, account, delivery summaries and directions. Marketplace forms, messaging, payments and account management reuse controlled web screens.
- Split the misleading Quotes and messages action into separate working actions. Collection dates use UK time.
- Matched the website's active delivery rules: exclude unpaid bookings for both roles; keep delivered customer bookings awaiting their confirmation; put delivered transporter bookings in completed history. Read-only API results remain owner-scoped with bounded queries and limited fields.
- Preserve website session-cookie and token protocol identifiers for compatibility. Administrator access remains on the website; native admin login is not implemented.
- Isolate the mobile TypeScript project from the website's compiler.

## Changes on 3 December

- Website and native login share the existing Session table through a bounded session store. A new login retains the four newest sessions and adds the new session. Serializable transactions and conflict retries protect the five-session cap.
- Password changes retain the current authenticated session and revoke the user's other browser/native sessions.
- Native login uses shared PostgreSQL rate-limit counters and returns HTTP 503 if the limiter is unavailable. The new `20261203010000_mobile_login_rate_limits` migration creates `MobileLoginRateLimit`; it has not been applied to a deployed database. This supersedes the earlier statement that no migration was needed.
- Retrying a failed private WebView clears the redirected window URL and repeats the authenticated POST handoff.
- Public registration, password-reset and information links now follow the validated API origin, preventing preview builds from sending users into production account flows.
- iOS configuration now records the registered Apple team and App Store Connect submission target. Expo's generated Info.plist sets `ITSAppUsesNonExemptEncryption=false` for the current system HTTPS/Keychain usage. Reassess this if cryptography changes.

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
- No compiled/signed iOS build or real-iPhone QA has completed. App Store Connect TestFlight shows **No Builds**.

## Release state and next steps

All four `/api/mobile/*` endpoints remain disabled unless `MOBILE_APP_ENABLED=true`. No production deployment, flag change or migration has been performed in this revision. Website authentication and the Prisma schema have changed in source; those changes are not live. No payment handler has been changed by this revision.

Before enabling mobile login in a reviewed test environment, review/apply the new rate-limit migration and deploy the updated backend. Configure the native build to use that working environment. The default origin remains `https://moveamotor.co.uk`; an unconfigured build cannot use the currently disabled production mobile API.

Next, link the owner's Expo project, complete signing, and build with the iOS `production` profile for internal TestFlight. The existing `preview` profile is ad hoc; `development` is simulator-only. Complete export-compliance information and verify the built privacy manifests/Apple processing result. Installing a TestFlight build is a testing milestone, not public release.

Real-device checks remain outstanding for native secure storage, login coexistence, expiry/revocation, cross-account isolation, WebView POST/cookie handoff, camera/photo/PDF uploads, location approval/denial, receipts, accessibility and external Stripe/bank returns.

Before public store submission, implement actual account/data deletion and the retention process: the existing closure endpoint soft-deletes the user and revokes sessions but retains data. Complete the in-app/public-web deletion paths, privacy disclosures, store assets, reviewer access and policy review. Push notifications, offline evidence, native evidence capture and universal/app links are not included.

## Observed owner setup — 3 December

| Service | Observed state |
| --- | --- |
| Apple Developer | Active Individual membership, team `HHGKQJ99T2`; bundle ID `uk.co.moveamotor.app` registered. |
| App Store Connect | Owner explicitly authorised acceptance of the separate terms, which were accepted. MoveAMotor iOS app record created: Apple ID `6842228159`, SKU `moveamotor-ios`, English (UK). TestFlight: **No Builds**. |
| Expo | Owner answered no/not sure about an account. Local EAS CLI not logged in; project linkage and signing not completed. |
| Google Play | Account created; identity verified. Android-device and phone verification pending; owner deferred this while continuing with iPhone. |

No new enrollment recommendation is implied by these observations. Current build commands and primary documentation links are in `mobile/README.md`.
