-- Eligibility metadata for the fictional transporter in the isolated review build.
-- No document, real policy, or change to the verification decision is needed.
DO $reviewer_insurance$
BEGIN
  PERFORM 1 FROM qa_mobile_control.installation
    WHERE singleton AND project_ref = 'yfgalazccebwspcnprig'
      AND baseline_version = 'qa-mobile-v1' AND fixtures_seeded_at IS NOT NULL
      AND source_schema_sha256 = '0206ff9dbbcf6060f52878d4a4e74a63e032968bc381e2fa880f10bb9f87f61f'
    FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Expected the isolated, seeded mobile QA project'; END IF;

  PERFORM 1 FROM public."TransporterVerification" v
    JOIN public."User" u ON u.id = v."transporterId"
    WHERE v.id = 'qa-verification-a' AND v.status = 'APPROVED'
      AND v."reviewNote" = 'Synthetic fixture approval only. No real verification performed.'
      AND u.id = 'qa-transporter-a' AND u.email = 'transporter.a@example.invalid'
      AND u.role = 'TRANSPORTER' AND u."accountStatus" = 'ACTIVE' AND NOT u."workRestricted"
    FOR UPDATE OF v, u;
  IF NOT FOUND THEN RAISE EXCEPTION 'Expected the approved synthetic Transporter A fixture'; END IF;

  IF EXISTS (
    SELECT 1 FROM public."VerificationDocument"
      WHERE "verificationId" = 'qa-verification-a' AND type = 'INSURANCE'
        AND status = 'APPROVED' AND "expiresAt"::date >= CURRENT_DATE
  ) THEN RETURN; END IF;
  IF EXISTS (
    SELECT 1 FROM public."VerificationDocument"
      WHERE "verificationId" = 'qa-verification-a' AND type = 'INSURANCE'
  ) THEN RAISE EXCEPTION 'Existing insurance needs separate review'; END IF;

  INSERT INTO public."VerificationDocument"
    (id, "verificationId", "uploaderId", type, "documentUrl", insurer,
     "expiresAt", status, "reviewedAt", "reviewNote")
  VALUES
    ('qa-reviewer-insurance-a', 'qa-verification-a', 'qa-transporter-a', 'INSURANCE',
     'qa-fixtures/no-file/reviewer-insurance-a', 'Fictional QA insurer',
     DATE '2099-12-31', 'APPROVED', CURRENT_TIMESTAMP,
     'Synthetic reviewer eligibility only. No real policy or uploaded document.');
END $reviewer_insurance$;
