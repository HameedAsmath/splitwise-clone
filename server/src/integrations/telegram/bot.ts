import { Bot } from "grammy";
import { env } from "../../config/env.js";

// Bot is null when TELEGRAM_BOT_TOKEN is not configured — all downstream code must check for null
export const bot: Bot | null = env.TELEGRAM_BOT_TOKEN
  ? new Bot(env.TELEGRAM_BOT_TOKEN)
  : null;

if (!bot) {
  console.warn("⚠️  TELEGRAM_BOT_TOKEN not set — Telegram bot disabled");
}
