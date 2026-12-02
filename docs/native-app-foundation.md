# MoveAMotor iPhone and Android preparation — 2 December 2026

The owner wants MoveAMotor downloadable from both app stores and reconfirmed that neither developer account has been registered. The existing 7 November Expo foundation has been brought onto the current production source, including the admin Customer Jobs feature.

## Implemented in this revision

- Renamed the native app and all app-facing copy to MoveAMotor. Production links and the default API origin use `https://moveamotor.co.uk`; existing reviewed Vercel preview origins remain supported.
- Set the proposed iOS/Android identifier to `uk.co.moveamotor.app`, Expo slug and URL scheme to `moveamotor`, and native platforms to iOS/Android. These identifiers have not been reserved with a store or attached to an Expo project.
- Reused the marketplace pin icon. Upgraded compatible Expo SDK 58 packages and added the required native `expo-font` dependency for tab icons.
- Preserved native customer/transporter sign-in, overview, activity, account, delivery summaries and directions. Marketplace forms, messaging, payments and account management reuse controlled web screens.
- Split the misleading Quotes and messages action into separate working actions. Collection dates use UK time.
- Matched the website's active delivery rules: exclude unpaid bookings for both roles; keep delivered customer bookings awaiting their confirmation; put delivered transporter bookings in completed history. Read-only API results remain owner-scoped with bounded queries and limited fields.
- Preserve website session-cookie and token protocol identifiers for compatibility. Administrator access remains on the website; native admin login is not implemented.
- Isolate the mobile TypeScript project from the website's compiler.

## Validation completed

- All 14 isolated mobile API/link tests pass, including the two new customer/transporter delivery visibility cases. The admin Customer Jobs regression suite also passes.
- Website TypeScript and production build pass on Next.js 16.3.8 with an unreachable local placeholder database; no production database or payment credentials used.
- Mobile TypeScript and ESLint pass.
- Online Expo Doctor passes **20/20 checks**, including dependency versions and native peer dependencies. An initial compatibility endpoint proxy timeout was followed by the successful full online Doctor run.
- Android and iOS JavaScript/Hermes bundle exports pass with Expo 58.1.1 / React Native 0.88.1. These are **not installable APK/AAB/IPA files**, compiled native builds, or evidence of real-device behaviour.
- Expo Continuous Native Generation successfully creates both native projects from configuration. Generated projects remain ignored and are not committed.
- Local HTTP checks against the built website confirm all four mobile endpoints return HTTP 503 with no-store and branded fallback copy while disabled.
- No real-account login, device/simulator QA, upload, payment, signing, tester invitation or store submission has run.

## Release state

This is an unpublished development app, not a store-ready release. All four `/api/mobile/*` endpoints remain disabled unless `MOBILE_APP_ENABLED=true`. No production environment flag, deployment, database schema, payment handler or website authentication has been changed by this app work. The website stays on the existing live deployment with admin Customer Jobs.

Before enabling the native API, reconcile website/native session coexistence (website login currently clears the user's other sessions), replace the process-local login limiter with a shared one, and test native secure storage plus POST/cookie handoff on both platforms.

Before store submission, implement the actual account/data deletion and retention process: the existing closure endpoint only soft-deletes the user and revokes sessions. Complete the in-app/public-web deletion paths, privacy declarations, signed device testing, uploads/location/receipts, Stripe and bank returns, store assets, reviewer access and policy review. Push notifications, offline evidence, native evidence capture and universal/app links are not included.

## Owner setup

The next owner action is developer-account enrollment plus an owner-controlled Expo build project. Apple directs sole proprietors to individual enrollment, showing their legal name as seller. Google directs business apps to an organisation account requiring verified business details and a D-U-N-S number. Registration sources and build commands are in `mobile/README.md`.

No memberships were purchased, agreements accepted, identity documents submitted, identifiers reserved or store listings created.
