-- Raw-SQL objects omitted from prisma/schema.prisma. QA baseline only.
-- Definitions: scripts/sql/production-schema-baseline.sql; the notification,
-- email-change, transport-type, collection-window and review-note migrations.
CREATE TABLE public."Notification" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
  "type" TEXT NOT NULL, "title" TEXT NOT NULL, "body" TEXT NOT NULL,
  "href" TEXT, "readAt" TIMESTAMPTZ, "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX "Notification_userId_createdAt_idx" ON public."Notification" ("userId", "createdAt" DESC);
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON public."Notification" ("userId", "readAt", "createdAt" DESC);

CREATE TABLE public."EmailChangeToken" (
  "id" TEXT PRIMARY KEY, "tokenHash" TEXT NOT NULL UNIQUE,
  "newEmail" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES public."User"("id") ON DELETE CASCADE,
  "expiresAt" TIMESTAMPTZ NOT NULL, "usedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX "EmailChangeToken_userId_expiresAt_idx" ON public."EmailChangeToken" ("userId", "expiresAt");
CREATE INDEX "EmailChangeToken_expiresAt_idx" ON public."EmailChangeToken" ("expiresAt");

CREATE TABLE public."MessageAttachment" (
  "id" TEXT PRIMARY KEY,
  "messageId" TEXT NOT NULL REFERENCES public."Message"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "storagePath" TEXT NOT NULL, "mimeType" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "MessageAttachment_messageId_createdAt_idx" ON public."MessageAttachment" ("messageId", "createdAt");

CREATE TABLE public."TransporterPayoutDetails" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL UNIQUE REFERENCES public."User"("id") ON DELETE CASCADE,
  "accountHolderName" TEXT NOT NULL, "sortCodeLast2" TEXT NOT NULL,
  "accountNumberLast4" TEXT NOT NULL, "detailsToken" TEXT NOT NULL,
  "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "TransporterPayoutDetails_userId_idx" ON public."TransporterPayoutDetails" ("userId");

ALTER TABLE public."TransportJob" ADD COLUMN "vehicleType" TEXT;
ALTER TABLE public."Booking"
  ADD COLUMN "podRecipientName" TEXT,
  ADD COLUMN "podNotes" TEXT,
  ADD COLUMN "podSubmittedAt" TIMESTAMPTZ,
  ADD COLUMN "pocReleasedByName" TEXT,
  ADD COLUMN "pocCondition" TEXT,
  ADD COLUMN "pocDamageNotes" TEXT,
  ADD COLUMN "pocSubmittedAt" TIMESTAMP(3);

ALTER TABLE public."TransportJob" ADD CONSTRAINT "TransportJob_transportType_check"
  CHECK ("transportType" IN ('ANY', 'DRIVEN', 'OPEN', 'ENCLOSED'));
ALTER TABLE public."Quote" ADD CONSTRAINT "Quote_proposed_collection_window_check" CHECK (
  ("proposedCollectionFrom" IS NULL AND "proposedCollectionUntil" IS NULL)
  OR ("proposedCollectionDate" IS NOT NULL
    AND "proposedCollectionFrom" IS NOT NULL AND "proposedCollectionUntil" IS NOT NULL
    AND "proposedCollectionFrom" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    AND "proposedCollectionUntil" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    AND "proposedCollectionFrom" < "proposedCollectionUntil")
);
ALTER TABLE public."DisputeReviewNote"
  ADD CONSTRAINT "DisputeReviewNote_kind_check" CHECK ("kind" IN ('REVIEW', 'OUTCOME')),
  ADD CONSTRAINT "DisputeReviewNote_body_check" CHECK (char_length("body") BETWEEN 1 AND 2000);
-- Prisma created the limiter table/index; add only constraints it cannot express.
ALTER TABLE public."MobileLoginRateLimit"
  ADD CONSTRAINT "MobileLoginRateLimit_count_check" CHECK ("count" > 0),
  ADD CONSTRAINT "MobileLoginRateLimit_keyHash_check" CHECK ("keyHash" ~ '^[a-f0-9]{64}$');
