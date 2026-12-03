-- A job and the database erasure commit together. The worker removes objects
-- using the Storage API. No foreign key: the account itself may no longer exist.
CREATE TABLE public."AccountErasureStorage" (
  "receiptHash" text PRIMARY KEY CHECK ("receiptHash" ~ '^[a-f0-9]{64}$'),
  "userId" text UNIQUE CHECK ("userId" <> '' AND position('/' in "userId") = 0),
  "avatarScope" text NOT NULL CHECK ("avatarScope" IN ('production','preview')),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "nextAttemptAt" timestamptz NOT NULL DEFAULT now(),
  "leaseToken" uuid,
  "completedAt" timestamptz,
  CHECK (("userId" IS NULL) = ("completedAt" IS NOT NULL))
);

CREATE INDEX "AccountErasureStorage_due_idx" ON public."AccountErasureStorage" ("nextAttemptAt") WHERE "completedAt" IS NULL;
CREATE INDEX "AccountErasureStorage_completed_idx" ON public."AccountErasureStorage" ("completedAt") WHERE "completedAt" IS NOT NULL;
ALTER TABLE public."AccountErasureStorage" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."AccountErasureStorage" FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public."AccountErasureStorage" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public."AccountErasureStorage" FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    REVOKE ALL ON TABLE public."AccountErasureStorage" FROM service_role;
  END IF;
END $$;
