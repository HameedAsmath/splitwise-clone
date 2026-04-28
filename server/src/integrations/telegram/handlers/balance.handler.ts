import type { CommandContext, Context } from "grammy";
import * as telegramService from "../telegram.service.js";
import { getGroupBalances } from "../../../modules/balances/balances.service.js";
import {
  formatBalances,
  formatNotLinkedGroup,
  formatNotLinkedUser,
} from "../formatter.service.js";

export async function balanceHandler(ctx: CommandContext<Context>) {
  const chat = ctx.chat;
  const from = ctx.from;

  if (!chat || chat.type === "private") {
    await ctx.reply("⚠️ The /balance command only works inside a linked Telegram group.");
    return;
  }

  if (!from) return;

  const [group, internalUser] = await Promise.all([
    telegramService.resolveGroup(String(chat.id)),
    telegramService.resolveUser(String(from.id)),
  ]);

  if (!group) {
    await ctx.reply(formatNotLinkedGroup(), { parse_mode: "HTML" });
    return;
  }

  if (!internalUser) {
    await ctx.reply(formatNotLinkedUser(), { parse_mode: "HTML" });
    return;
  }

  const { debts, memberBalances } = await getGroupBalances(group.id, true);

  // Build a userId→name map for the formatter
  const userNamesById: Record<string, string> = {};
  for (const m of memberBalances) {
    userNamesById[m.userId] = m.name;
  }

  await ctx.reply(
    formatBalances(debts, group.currency, group.name, internalUser.id, userNamesById),
    { parse_mode: "HTML" }
  );
}
