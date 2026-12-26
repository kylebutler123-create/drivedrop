-- No client API may list tokens or receipts. Logout/account closure cascades.
CREATE TABLE public."PushDevice" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "sessionId" TEXT NOT NULL UNIQUE REFERENCES public."Session"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "token" TEXT NOT NULL UNIQUE,
  "platform" TEXT NOT NULL CHECK ("platform" IN ('ios','android')),
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
CREATE TABLE public."PushReceipt" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "deviceId" TEXT NOT NULL REFERENCES public."PushDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
CREATE INDEX "PushReceipt_deviceId_idx" ON public."PushReceipt" ("deviceId");
CREATE INDEX "PushReceipt_createdAt_idx" ON public."PushReceipt" ("createdAt");
ALTER TABLE public."PushDevice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."PushReceipt" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."PushDevice", public."PushReceipt" FROM PUBLIC, anon, authenticated;
CREATE POLICY "Server only" ON public."PushDevice" FOR ALL USING (false) WITH CHECK (false);
CREATE POLICY "Server only" ON public."PushReceipt" FOR ALL USING (false) WITH CHECK (false);
