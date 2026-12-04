-- Read-only postflight. Returns metadata/counts only, never credentials or user rows.
SELECT jsonb_build_object(
  'project_ref', (SELECT project_ref FROM qa_mobile_control.installation WHERE singleton),
  'baseline_version', (SELECT baseline_version FROM qa_mobile_control.installation WHERE singleton),
  'fixtures_seeded', (SELECT fixtures_seeded_at IS NOT NULL FROM qa_mobile_control.installation WHERE singleton),
  'postgres_version', current_setting('server_version'),
  'application_table_count', (SELECT count(*) FROM pg_tables WHERE schemaname='public'),
  'rls_table_count', (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN ('public','qa_mobile_control') AND c.relkind='r' AND c.relrowsecurity),
  'forbidden_client_grants', (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    CROSS JOIN pg_roles r WHERE n.nspname IN ('public','qa_mobile_control') AND c.relkind='r'
      AND r.rolname IN ('anon','authenticated','service_role')
      AND has_table_privilege(r.rolname,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')),
  'fixture_counts', jsonb_build_object(
    'User', (SELECT count(*) FROM public."User"),
    'TransporterVerification', (SELECT count(*) FROM public."TransporterVerification"),
    'TransportJob', (SELECT count(*) FROM public."TransportJob"),
    'Quote', (SELECT count(*) FROM public."Quote"),
    'Booking', (SELECT count(*) FROM public."Booking"),
    'BookingPayment', (SELECT count(*) FROM public."BookingPayment"),
    'TrackingEvent', (SELECT count(*) FROM public."TrackingEvent"),
    'Message', (SELECT count(*) FROM public."Message"),
    'Notification', (SELECT count(*) FROM public."Notification"),
    'Session', (SELECT count(*) FROM public."Session"),
    'MobileLoginRateLimit', (SELECT count(*) FROM public."MobileLoginRateLimit")
  ),
  'non_fixture_users', (SELECT count(*) FROM public."User" WHERE "dailyJobEmails" OR NOT (
    (id, email) IN (('qa-customer-a','customer.a@example.invalid'), ('qa-customer-b','customer.b@example.invalid'),
      ('qa-transporter-a','transporter.a@example.invalid'), ('qa-transporter-b','transporter.b@example.invalid'))
    OR (id = 'qa-phone-checkout-transporter' AND email = 'phone-checkout-transporter@example.invalid'
      AND role = 'TRANSPORTER' AND "passwordHash" = '!'))),
  'external_payment_identifiers', (SELECT count(*) FROM public."BookingPayment" WHERE provider<>'TEST' OR "providerReference" IS NOT NULL),
  'customer_a_active', (SELECT count(*) FROM public."Booking" WHERE "customerId"='qa-customer-a' AND "customerConfirmedAt" IS NULL AND status NOT IN ('PENDING_PAYMENT','CANCELLED')),
  'transporter_a_active', (SELECT count(*) FROM public."Booking" WHERE "transporterId"='qa-transporter-a' AND status NOT IN ('PENDING_PAYMENT','DELIVERED','CANCELLED'))
) AS qa_mobile_verification;
