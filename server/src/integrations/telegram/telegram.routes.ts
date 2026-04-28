import { Router } from "express";
import { webhookCallback } from "grammy";
import { bot } from "./bot.js";
import { env } from "../../config/env.js";

const router = Router();

// Only register the webhook handler in production.
// In development the bot uses long-polling (bot.start()), and calling
// webhookCallback() here would set grammy's internal webhook flag and
// prevent bot.start() from working.
if (bot && env.NODE_ENV === "production" && env.TELEGRAM_WEBHOOK_URL) {
  const token = env.TELEGRAM_BOT_TOKEN ?? "";
  router.post(
    `/webhook/${token}`,
    webhookCallback(bot, "express", {
      ...(env.TELEGRAM_WEBHOOK_SECRET
        ? { secretToken: env.TELEGRAM_WEBHOOK_SECRET }
        : {}),
    })
  );
}

export default router;
