CREATE TABLE public."TransporterSummary" (
  "id" TEXT PRIMARY KEY,
  "actor" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "scheduledAt" TIMESTAMPTZ(3),
  "startedAt" TIMESTAMPTZ(3),
  "listingIds" TEXT[] NOT NULL,
  "versions" TEXT[] NOT NULL,
  "jobs" INTEGER NOT NULL,
  "scrap" INTEGER NOT NULL,
  "recipients" INTEGER NOT NULL,
  "accepted" INTEGER NOT NULL DEFAULT 0,
  "removed" INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX "TransporterSummary_status_scheduledAt_idx" ON public."TransporterSummary" ("status","scheduledAt");
CREATE INDEX "TransporterSummary_createdAt_idx" ON public."TransporterSummary" ("createdAt");
ALTER TABLE public."TransporterSummary" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."TransporterSummary" FROM PUBLIC;
DO $$ DECLARE r TEXT;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON public."TransporterSummary" FROM %I', r);
    END IF;
  END LOOP;
END $$;
CREATE POLICY "Server only" ON public."TransporterSummary" AS RESTRICTIVE FOR ALL TO PUBLIC USING (false) WITH CHECK (false);
