CREATE TABLE "MobileLoginRateLimit" (
  "keyHash" TEXT PRIMARY KEY,
  "count" INTEGER NOT NULL CHECK ("count" > 0),
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "MobileLoginRateLimit_keyHash_check" CHECK ("keyHash" ~ '^[a-f0-9]{64}$')
);

CREATE INDEX "MobileLoginRateLimit_expiresAt_idx" ON "MobileLoginRateLimit" ("expiresAt");

ALTER TABLE "MobileLoginRateLimit" ENABLE ROW LEVEL SECURITY;
-- Only the server-side Prisma connection may use these counters.
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  REVOKE ALL ON "MobileLoginRateLimit" FROM anon;
 END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  REVOKE ALL ON "MobileLoginRateLimit" FROM authenticated;
 END IF;
END $$;
