ALTER TABLE public."User" ADD COLUMN "verifiedMobile" TEXT, ADD COLUMN "pendingEmail" TEXT;
CREATE UNIQUE INDEX "User_verifiedMobile_key" ON public."User" ("verifiedMobile");
CREATE TABLE public."SmsDispatch" (
  "id" TEXT PRIMARY KEY,
  "purpose" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "recipientKey" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "SmsDispatch_createdAt_idx" ON public."SmsDispatch" ("createdAt");
ALTER TABLE public."SmsDispatch" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."SmsDispatch" FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
   REVOKE ALL ON public."SmsDispatch" FROM anon;
 END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
   REVOKE ALL ON public."SmsDispatch" FROM authenticated;
 END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
   REVOKE ALL ON public."SmsDispatch" FROM service_role;
 END IF;
END $$;
CREATE POLICY "Server only" ON public."SmsDispatch" AS RESTRICTIVE FOR ALL TO PUBLIC USING (false) WITH CHECK (false);
