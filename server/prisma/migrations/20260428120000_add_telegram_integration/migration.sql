-- Add Telegram fields to users
ALTER TABLE "users" ADD COLUMN "telegramId" TEXT UNIQUE;
ALTER TABLE "users" ADD COLUMN "telegramUsername" TEXT;

-- Telegram group linking
CREATE TABLE "telegram_groups" (
    "id" TEXT NOT NULL,
    "telegramChatId" TEXT NOT NULL,
    "internalGroupId" TEXT NOT NULL,
    "linkedByTelegramId" TEXT NOT NULL,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "telegram_groups_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "telegram_groups_telegramChatId_key" ON "telegram_groups"("telegramChatId");
CREATE UNIQUE INDEX "telegram_groups_internalGroupId_key" ON "telegram_groups"("internalGroupId");

ALTER TABLE "telegram_groups"
    ADD CONSTRAINT "telegram_groups_internalGroupId_fkey"
    FOREIGN KEY ("internalGroupId") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Short-lived tokens for account linking (web app → bot)
CREATE TABLE "telegram_link_tokens" (
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "telegram_link_tokens_pkey" PRIMARY KEY ("token")
);

-- Idempotency guard for Telegram webhook re-deliveries
CREATE TABLE "processed_telegram_updates" (
    "updateId" BIGINT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "processed_telegram_updates_pkey" PRIMARY KEY ("updateId")
);
