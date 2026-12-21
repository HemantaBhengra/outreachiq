-- This migration may be retried after a partial application. Every creation
-- is idempotent so existing tables and indexes are preserved.
CREATE TABLE IF NOT EXISTS "EmailEvent" (
    "id" TEXT NOT NULL,
    "providerEventId" TEXT NOT NULL,
    "deliveryId" TEXT,
    "email" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SuppressionList" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SuppressionList_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "EmailEvent_providerEventId_key" ON "EmailEvent"("providerEventId");
CREATE INDEX IF NOT EXISTS "EmailEvent_deliveryId_idx" ON "EmailEvent"("deliveryId");
CREATE INDEX IF NOT EXISTS "EmailEvent_email_type_idx" ON "EmailEvent"("email", "type");
CREATE UNIQUE INDEX IF NOT EXISTS "SuppressionList_email_key" ON "SuppressionList"("email");
CREATE INDEX IF NOT EXISTS "SuppressionList_reason_idx" ON "SuppressionList"("reason");

CREATE INDEX IF NOT EXISTS "Campaign_userId_status_idx" ON "Campaign"("userId", "status");
CREATE INDEX IF NOT EXISTS "Campaign_userId_createdAt_idx" ON "Campaign"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "EmailDelivery_campaignId_status_idx" ON "EmailDelivery"("campaignId", "status");
CREATE INDEX IF NOT EXISTS "EmailDelivery_status_idx" ON "EmailDelivery"("status");
CREATE INDEX IF NOT EXISTS "EmailDelivery_email_idx" ON "EmailDelivery"("email");
CREATE INDEX IF NOT EXISTS "Lead_userId_status_idx" ON "Lead"("userId", "status");
CREATE INDEX IF NOT EXISTS "Lead_campaignId_status_idx" ON "Lead"("campaignId", "status");

-- Keep all records while removing references to rows that do not exist.
-- These columns are optional in the Prisma schema, so NULL is valid.
UPDATE "EmailDelivery" d
SET "campaignId" = NULL
WHERE d."campaignId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "Campaign" c WHERE c."id" = d."campaignId");

UPDATE "Lead" l
SET "userId" = NULL
WHERE l."userId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u."id" = l."userId");

UPDATE "Lead" l
SET "campaignId" = NULL
WHERE l."campaignId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "Campaign" c WHERE c."id" = l."campaignId");

UPDATE "EmailEvent" e
SET "deliveryId" = NULL
WHERE e."deliveryId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "EmailDelivery" d WHERE d."id" = e."deliveryId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Campaign_userId_fkey' AND conrelid = '"Campaign"'::regclass) THEN
        ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Lead_userId_fkey' AND conrelid = '"Lead"'::regclass) THEN
        ALTER TABLE "Lead" ADD CONSTRAINT "Lead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Lead_campaignId_fkey' AND conrelid = '"Lead"'::regclass) THEN
        ALTER TABLE "Lead" ADD CONSTRAINT "Lead_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'EmailDelivery_campaignId_fkey' AND conrelid = '"EmailDelivery"'::regclass) THEN
        ALTER TABLE "EmailDelivery" ADD CONSTRAINT "EmailDelivery_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'EmailEvent_deliveryId_fkey' AND conrelid = '"EmailEvent"'::regclass) THEN
        ALTER TABLE "EmailEvent" ADD CONSTRAINT "EmailEvent_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "EmailDelivery"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;
