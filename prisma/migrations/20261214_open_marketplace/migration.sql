-- Additive migration. No payment, booking, quote or request data is rewritten.
SET LOCAL lock_timeout='3s';
ALTER TABLE public."User" ADD COLUMN "emailVerifiedAt" timestamp(3), ADD COLUMN "emailVerificationSource" text, ADD COLUMN "marketProfile" jsonb;
UPDATE public."User" SET "emailVerifiedAt"=now(), "emailVerificationSource"='existing-account' WHERE "accountStatus"='ACTIVE' AND "emailVerifiedAt" IS NULL;
ALTER TABLE public."TransportJob" ADD COLUMN IF NOT EXISTS "vehicleType" text;
ALTER TABLE public."TransportJob" ADD COLUMN "windowEnd" timestamp(3), ADD COLUMN "marketDetails" jsonb, ADD COLUMN "marketHidden" boolean NOT NULL DEFAULT false, ADD COLUMN "withdrawnAt" timestamp(3);
-- Keep all four valid transport types and allow a fifth for scrap sales.
ALTER TABLE public."TransportJob" DROP CONSTRAINT IF EXISTS "TransportJob_transportType_check",
 ADD CONSTRAINT "TransportJob_transportType_check" CHECK ("transportType" IN ('ANY','DRIVEN','OPEN','ENCLOSED','SCRAP'));
ALTER TABLE public."Quote" ADD COLUMN "marketRevision" timestamp(3), ADD COLUMN "previousPence" integer, ADD COLUMN "voiceId" text, ADD COLUMN "withdrawnAt" timestamp(3);
CREATE TABLE public."MarketCode" (email text PRIMARY KEY, digest text NOT NULL, challenge text NOT NULL, attempts integer NOT NULL DEFAULT 0, expires timestamp(3) NOT NULL, sent timestamp(3) NOT NULL DEFAULT now(), data jsonb NOT NULL);
CREATE TABLE public."MarketMessage" (id text PRIMARY KEY, "quoteId" text NOT NULL REFERENCES public."Quote"(id) ON DELETE CASCADE, sender text NOT NULL, body text NOT NULL, "imageId" text, "audioId" text, "createdAt" timestamp(3) NOT NULL DEFAULT now());
CREATE INDEX "MarketMessage_quoteId_createdAt_idx" ON public."MarketMessage" ("quoteId","createdAt");
CREATE TABLE public."MarketMedia" (id text PRIMARY KEY, author text NOT NULL, kind text NOT NULL, mime text NOT NULL, bytes bytea NOT NULL);
CREATE INDEX "MarketMedia_author_idx" ON public."MarketMedia"(author);
CREATE TABLE public."MarketInbox" (owner text PRIMARY KEY, settings jsonb NOT NULL);
CREATE TABLE public."MarketTicket" (id text PRIMARY KEY, kind text NOT NULL, author text, content jsonb NOT NULL, done boolean NOT NULL DEFAULT false, response text, "createdAt" timestamp(3) NOT NULL DEFAULT now());
CREATE INDEX "MarketTicket_author_idx" ON public."MarketTicket"(author);
CREATE TABLE public."MarketAudit" (id text PRIMARY KEY, actor text NOT NULL, action text NOT NULL, target text NOT NULL, reason text NOT NULL, "createdAt" timestamp(3) NOT NULL DEFAULT now());
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['MarketCode','MarketMessage','MarketMedia','MarketInbox','MarketTicket','MarketAudit'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated',t);
 END LOOP;
END $$;
