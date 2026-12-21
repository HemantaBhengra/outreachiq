ALTER TABLE "Lead"
  ADD COLUMN IF NOT EXISTS "consentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "consentSource" TEXT;

ALTER TABLE "EmailDelivery"
  ADD COLUMN IF NOT EXISTS "providerMessageId" TEXT;

CREATE INDEX IF NOT EXISTS "Lead_userId_consentAt_idx"
  ON "Lead"("userId", "consentAt");

CREATE UNIQUE INDEX IF NOT EXISTS "EmailDelivery_providerMessageId_key"
  ON "EmailDelivery"("providerMessageId");
