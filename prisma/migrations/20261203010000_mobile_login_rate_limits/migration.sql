CREATE TABLE public."MobileLoginRateLimit" (
  "keyHash" TEXT PRIMARY KEY,
  "count" INTEGER NOT NULL CHECK ("count" > 0),
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "MobileLoginRateLimit_keyHash_check" CHECK ("keyHash" ~ '^[a-f0-9]{64}$')
);

CREATE INDEX "MobileLoginRateLimit_expiresAt_idx" ON public."MobileLoginRateLimit" ("expiresAt");

ALTER TABLE public."MobileLoginRateLimit" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."MobileLoginRateLimit" FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public."MobileLoginRateLimit" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public."MobileLoginRateLimit" FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    REVOKE ALL ON TABLE public."MobileLoginRateLimit" FROM service_role;
  END IF;
END $$;
