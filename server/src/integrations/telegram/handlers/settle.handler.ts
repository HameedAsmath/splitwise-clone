import type { CommandContext, Context } from "grammy";
import * as telegramService from "../telegram.service.js";
import { recordSettlement } from "../../../modules/balances/balances.service.js";
import { parseSettle } from "../parser.service.js";
import {
  formatSettlementRecorded,
  formatNotLinkedGroup,
  formatNotLinkedUser,
} from "../formatter.service.js";

export async function settleHandler(ctx: CommandContext<Context>) {
  const chat = ctx.chat;
  const from = ctx.from;

  if (!chat || chat.type === "private") {
    await ctx.reply("⚠️ The /settle command only works inside a linked Telegram group.");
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

  // No args → show instructions
  if (!ctx.match.trim()) {
    await ctx.reply(
      `💸 <b>Record a payment</b>\n\n` +
        `To settle up, use:\n` +
        `<code>/settle @username &lt;amount&gt;</code>\n\n` +
        `Example: <code>/settle @alice 500</code>\n\n` +
        `This records that you paid @alice ${group.currency} 500.\n` +
        `You can also use <code>/balance</code> to see who you owe.`,
      { parse_mode: "HTML" }
    );
    return;
  }

  const parsed = parseSettle(ctx.match);
  if (!parsed) {
    await ctx.reply(
      `❌ <b>Invalid format.</b>\n\n` +
        `Usage: <code>/settle @username &lt;amount&gt;</code>\n` +
        `Example: <code>/settle @alice 500</code>`,
      { parse_mode: "HTML" }
    );
    return;
  }

  const recipient = await telegramService.resolveUsernameInGroup(
    parsed.targetUsername,
    group.id
  );
  if (!recipient) {
    await ctx.reply(
      `⚠️ <b>@${parsed.targetUsername}</b> is not a linked member of this group.\n\n` +
        `They need to link their Telegram account on the Splitwise web app.`,
      { parse_mode: "HTML" }
    );
    return;
  }

  if (recipient.id === internalUser.id) {
    await ctx.reply("❌ You cannot settle with yourself.", { parse_mode: "HTML" });
    return;
  }

  await recordSettlement(group.id, internalUser.id, recipient.id, parsed.amount);

  await ctx.reply(
    formatSettlementRecorded(
      internalUser.name,
      recipient.name,
      parsed.amount,
      group.currency
    ),
    { parse_mode: "HTML" }
  );
}
