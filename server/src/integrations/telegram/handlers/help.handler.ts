import type { CommandContext, Context } from "grammy";
import { formatHelp } from "../formatter.service.js";

export async function helpHandler(ctx: CommandContext<Context>) {
  await ctx.reply(formatHelp(), { parse_mode: "HTML" });
}
