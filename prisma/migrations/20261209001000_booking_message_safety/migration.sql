CREATE TABLE "MessageBlock" (
    "blockerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "blockedId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY ("blockerId", "blockedId"),
    CHECK ("blockerId" <> "blockedId")
);
CREATE INDEX "MessageBlock_blockedId_idx" ON "MessageBlock"("blockedId");
CREATE TABLE "BookingMessageReport" (
    "reporterId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "messageId" TEXT NOT NULL REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    PRIMARY KEY ("reporterId", "messageId")
);
CREATE INDEX "BookingMessageReport_reviewedAt_createdAt_idx" ON "BookingMessageReport"("reviewedAt", "createdAt");
CREATE INDEX "BookingMessageReport_messageId_idx" ON "BookingMessageReport"("messageId");
ALTER TABLE "MessageBlock" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BookingMessageReport" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "MessageBlock", "BookingMessageReport" FROM PUBLIC, anon, authenticated, service_role;
