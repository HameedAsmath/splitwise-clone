import type { CommandContext, Context } from "grammy";
import * as telegramService from "../telegram.service.js";
import * as expensesService from "../../../modules/expenses/expenses.service.js";
import { parseAdd } from "../parser.service.js";
import { formatExpenseAdded, formatNotLinkedGroup, formatNotLinkedUser } from "../formatter.service.js";

export async function addHandler(ctx: CommandContext<Context>) {
  const chat = ctx.chat;
  const from = ctx.from;

  if (!chat || chat.type === "private") {
    await ctx.reply("⚠️ The /add command only works inside a linked Telegram group.");
    return;
  }

  if (!from) return;

  // Resolve group and user in parallel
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

  const parsed = parseAdd(ctx.match);
  if (!parsed) {
    await ctx.reply(
      `❌ <b>Invalid format.</b>\n\n` +
        `Usage: <code>/add &lt;amount&gt; &lt;description&gt;</code>\n\n` +
        `Examples:\n` +
        `• <code>/add 500 dinner</code>\n` +
        `• <code>/add 500 dinner @alice</code> <i>(alice paid)</i>`,
      { parse_mode: "HTML" }
    );
    return;
  }

  // Determine who paid
  let payerId = internalUser.id;
  if (parsed.paidByUsername) {
    const payer = await telegramService.resolveUsernameInGroup(
      parsed.paidByUsername,
      group.id
    );
    if (!payer) {
      await ctx.reply(
        `⚠️ <b>@${parsed.paidByUsername}</b> is not a linked member of this group.\n\n` +
          `They need to link their Telegram account on the Splitwise web app first.`,
        { parse_mode: "HTML" }
      );
      return;
    }
    payerId = payer.id;
  }

  const expense = await expensesService.createExpense(group.id, internalUser.id, {
    title: parsed.description,
    amount: parsed.amount,
    paidById: payerId,
    splitType: "EQUAL",
  });

  await ctx.reply(formatExpenseAdded(expense, group.currency, group.name), {
    parse_mode: "HTML",
  });
}
