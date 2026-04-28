import type { Bot, BotError, Context, NextFunction } from "grammy";
import * as telegramService from "./telegram.service.js";
import { startHandler } from "./handlers/start.handler.js";
import { linkHandler } from "./handlers/link.handler.js";
import { addHandler } from "./handlers/add.handler.js";
import { splitHandler } from "./handlers/split.handler.js";
import { balanceHandler } from "./handlers/balance.handler.js";
import { settleHandler } from "./handlers/settle.handler.js";
import { helpHandler } from "./handlers/help.handler.js";

export function setupTelegramBot(bot: Bot<Context>) {
  // Idempotency middleware — skip duplicate update deliveries
  bot.use(async (ctx: Context, next: NextFunction) => {
    const alreadyProcessed = await telegramService.markUpdateProcessed(
      ctx.update.update_id
    );
    if (alreadyProcessed) return;
    await next();
  });

  // Commands available in DM
  bot.command("start", startHandler);
  bot.command("help", helpHandler);

  // Commands available in groups
  bot.command("link", linkHandler);
  bot.command("add", addHandler);
  bot.command("split", splitHandler);
  bot.command("balance", balanceHandler);
  bot.command("settle", settleHandler);

  // Global error handler
  bot.catch((err: BotError<Context>) => {
    const ctx = err.ctx;
    console.error(`[Telegram Bot] Error on update ${ctx.update.update_id}:`, err.error);
    ctx
      .reply("⚙️ Something went wrong. Please try again.")
      .catch(() => null);
  });
}
