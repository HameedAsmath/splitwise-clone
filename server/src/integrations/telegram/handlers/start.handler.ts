import type { CommandContext, Context } from "grammy";
import * as telegramService from "../telegram.service.js";
import { formatHelp } from "../formatter.service.js";

export async function startHandler(ctx: CommandContext<Context>) {
  const code = ctx.match.trim();
  const telegramId = String(ctx.from?.id ?? "");

  // /start <code> — account linking flow
  if (code && telegramId) {
    const user = await telegramService.consumeLinkToken(
      code,
      telegramId,
      ctx.from?.username
    );

    if (user) {
      await ctx.reply(
        `✅ <b>Account linked!</b>\n\n` +
          `Hello <b>${ctx.from?.first_name ?? "there"}</b>! ` +
          `Your Splitwise account (<b>${user.name}</b>) is now connected.\n\n` +
          `You can now use expense commands inside your linked groups.\n` +
          `Send /help to see all available commands.`,
        { parse_mode: "HTML" }
      );
      return;
    }

    await ctx.reply(
      `❌ <b>Invalid or expired code.</b>\n\n` +
        `Please go to your Splitwise profile page and generate a new link code.`,
      { parse_mode: "HTML" }
    );
    return;
  }

  // Plain /start — welcome message
  await ctx.reply(formatHelp(), { parse_mode: "HTML" });
}
