CREATE TABLE public."AdminAnnouncement" (
  "id" TEXT PRIMARY KEY,
  "actor" TEXT NOT NULL,
  "digest" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sentAt" TIMESTAMPTZ(3),
  "channel" TEXT NOT NULL,
  "audience" TEXT NOT NULL,
  "subject" TEXT,
  "body" TEXT,
  "quantity" INTEGER NOT NULL,
  "accepted" INTEGER NOT NULL DEFAULT 0,
  "rejected" INTEGER NOT NULL DEFAULT 0,
  "complete" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX "AdminAnnouncement_sentAt_idx" ON public."AdminAnnouncement" ("sentAt");
CREATE INDEX "AdminAnnouncement_digest_idx" ON public."AdminAnnouncement" ("digest");
ALTER TABLE public."AdminAnnouncement" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."AdminAnnouncement" FROM PUBLIC;
DO $$ DECLARE r TEXT;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON public."AdminAnnouncement" FROM %I', r);
    END IF;
  END LOOP;
END $$;
CREATE POLICY "Server only" ON public."AdminAnnouncement" AS RESTRICTIVE FOR ALL TO PUBLIC USING (false) WITH CHECK (false);
