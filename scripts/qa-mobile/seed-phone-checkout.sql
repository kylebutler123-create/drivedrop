-- Two disposable quotes for Customer A's signed phone builds. No booking, card
-- authorisation or payment is created here. Unused quotes expire 30 days after
-- installation. Reapplying this seed never extends a date or reopens a quote.
DO $phone_checkout$
DECLARE
  carrier CONSTANT text := 'qa-phone-checkout-transporter';
  verification CONSTANT text := 'qa-phone-checkout-verification';
  insurance CONSTANT text := 'qa-phone-checkout-insurance';
  device text;
  job_id text;
  quote_id text;
  existing integer;
BEGIN
  PERFORM 1 FROM qa_mobile_control.installation
    WHERE singleton AND project_ref = 'yfgalazccebwspcnprig'
      AND baseline_version = 'qa-mobile-v1' AND fixtures_seeded_at IS NOT NULL
      AND source_schema_sha256 = '0206ff9dbbcf6060f52878d4a4e74a63e032968bc381e2fa880f10bb9f87f61f'
    FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (
    SELECT 1 FROM public."User" WHERE id = 'qa-customer-a' AND role = 'CUSTOMER'
      AND email = 'customer.a@example.invalid' AND "accountStatus" = 'ACTIVE'
  ) THEN RAISE EXCEPTION 'Expected the seeded phone QA installation and Customer A'; END IF;

  SELECT (SELECT count(*) FROM public."User" WHERE id = carrier)
    + (SELECT count(*) FROM public."TransporterVerification" WHERE id = verification)
    + (SELECT count(*) FROM public."VerificationDocument" WHERE id = insurance)
    + (SELECT count(*) FROM public."TransportJob" WHERE id IN ('qa-phone-checkout-job-ios', 'qa-phone-checkout-job-android'))
    + (SELECT count(*) FROM public."Quote" WHERE id IN ('qa-phone-checkout-quote-ios', 'qa-phone-checkout-quote-android'))
    INTO existing;
  IF existing NOT IN (0, 7) THEN RAISE EXCEPTION 'Incomplete or conflicting phone checkout fixtures'; END IF;

  IF existing = 0 THEN
    INSERT INTO public."User" (id, email, name, role, "passwordHash", "dailyJobEmails", "adminNote")
    VALUES (carrier, 'phone-checkout-transporter@example.invalid', 'QA Checkout Transport', 'TRANSPORTER',
      '!', false, 'Fictional phone checkout fixture. Sign-in disabled.');
    INSERT INTO public."TransporterVerification" (id, "transporterId", "businessName", "businessAddress",
      phone, status, "submittedAt", "reviewedAt", "reviewNote", "updatedAt")
    VALUES (verification, carrier, 'QA Checkout Transport', 'Fictional QA depot', '00000000000', 'APPROVED',
      now(), now(), 'Synthetic fixture only. No real business or verification.', now());
    INSERT INTO public."VerificationDocument" (id, "verificationId", "uploaderId", type, "documentUrl",
      insurer, "expiresAt", status, "reviewedAt", "reviewNote")
    VALUES (insurance, verification, carrier, 'INSURANCE', 'qa-fixtures/no-file/phone-checkout-insurance',
      'Fictional QA insurer', current_date + interval '60 days', 'APPROVED', now(),
      'Synthetic eligibility metadata only. No uploaded document, policy or actual insurance.');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public."User" u
      JOIN public."TransporterVerification" v ON v."transporterId" = u.id
      JOIN public."VerificationDocument" d ON d."verificationId" = v.id
    WHERE u.id = carrier AND u.email = 'phone-checkout-transporter@example.invalid'
      AND u.role = 'TRANSPORTER' AND u."passwordHash" = '!' AND NOT u."dailyJobEmails"
      AND v.id = verification AND v.status = 'APPROVED' AND d.id = insurance
      AND d."uploaderId" = carrier AND d.type = 'INSURANCE' AND d.status = 'APPROVED'
      AND d."documentUrl" = 'qa-fixtures/no-file/phone-checkout-insurance'
  ) THEN RAISE EXCEPTION 'Conflicting phone checkout carrier'; END IF;

  FOREACH device IN ARRAY ARRAY['ios', 'android'] LOOP
    job_id := 'qa-phone-checkout-job-' || device;
    quote_id := 'qa-phone-checkout-quote-' || device;
    IF existing = 0 THEN
      INSERT INTO public."TransportJob" (id, "customerId", collection, delivery, "vehicleMake", "vehicleModel",
        registration, "vehicleType", "collectionDate", "collectionFrom", "collectionUntil", status)
      VALUES (job_id, 'qa-customer-a', 'Fictional QA collection depot', 'Fictional QA delivery depot',
        'Phone checkout', CASE device WHEN 'ios' THEN 'iPhone' ELSE 'Android' END, 'QA TEST', 'CAR',
        current_date + interval '30 days', '09:00', '17:00', 'QUOTED');
      INSERT INTO public."Quote" (id, "jobId", "transporterId", "pricePence", "expiresAt", message)
      VALUES (quote_id, job_id, carrier, 100, current_date + interval '30 days',
        'Phone checkout test quote. No vehicle will be moved.');
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public."Quote" q JOIN public."TransportJob" j ON j.id = q."jobId"
      WHERE q.id = quote_id AND j.id = job_id AND j."customerId" = 'qa-customer-a'
        AND j."vehicleMake" = 'Phone checkout' AND q."transporterId" = carrier AND q."pricePence" = 100
    ) THEN RAISE EXCEPTION 'Conflicting phone checkout quote'; END IF;
  END LOOP;
END $phone_checkout$;
