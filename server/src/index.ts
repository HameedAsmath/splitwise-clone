import "dotenv/config";
import { env } from "./config/env.js";
import app from "./app.js";
import { bot } from "./integrations/telegram/bot.js";
import { setupTelegramBot } from "./integrations/telegram/setup.js";

app.listen(env.PORT, () => {
  console.log(`✅ Server running on http://localhost:${env.PORT}`);
  console.log(`   Environment: ${env.NODE_ENV}`);
});

// Start Telegram bot
if (bot) {
  setupTelegramBot(bot);

  if (env.NODE_ENV === "production" && env.TELEGRAM_WEBHOOK_URL) {
    // Production: use webhook (registered by Express route, set URL here)
    bot.api
      .setWebhook(
        `${env.TELEGRAM_WEBHOOK_URL}/integrations/telegram/webhook/${env.TELEGRAM_BOT_TOKEN}`,
        ...(env.TELEGRAM_WEBHOOK_SECRET
          ? [{ secret_token: env.TELEGRAM_WEBHOOK_SECRET }]
          : [])
      )
      .then(() => console.log("✅ Telegram webhook registered"))
      .catch((e: unknown) => console.error("❌ Telegram webhook error:", e));
  } else {
    // Development: long-polling (no public URL needed)
    // Remove any stale webhook so polling can start cleanly
    bot.api
      .deleteWebhook({ drop_pending_updates: false })
      .then(() =>
        bot!.start({ onStart: () => console.log("✅ Telegram bot polling started") })
      )
      .catch((e: unknown) => console.error("❌ Telegram bot error:", e));
  }
}
