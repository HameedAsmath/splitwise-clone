import type { CommandContext, Context } from "grammy";
import { prisma } from "../../../../lib/prisma.js";
import * as telegramService from "../telegram.service.js";
import * as expensesService from "../../../modules/expenses/expenses.service.js";
import { parseSplit } from "../parser.service.js";
import {
  formatExpenseSplit,
  formatNotLinkedGroup,
  formatNotLinkedUser,
} from "../formatter.service.js";

export async function splitHandler(ctx: CommandContext<Context>) {
  const chat = ctx.chat;
  const from = ctx.from;

  if (!chat || chat.type === "private") {
    await ctx.reply("⚠️ The /split command only works inside a linked Telegram group.");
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

  const parsed = parseSplit(ctx.match);
  if (!parsed) {
    await ctx.reply(
      `❌ <b>Invalid format.</b>\n\n` +
        `Usage: <code>/split &lt;amount&gt; &lt;description&gt; @user1 @user2</code>\n\n` +
        `Examples:\n` +
        `• <code>/split 1000 rent @alice @bob</code>\n` +
        `• <code>/split 600 taxi</code> <i>(splits with everyone)</i>`,
      { parse_mode: "HTML" }
    );
    return;
  }

  // Resolve mentioned usernames to internal user IDs within this group
  let participantIds: string[] = [internalUser.id];

  if (parsed.mentionedUsernames.length > 0) {
    const resolved = await Promise.all(
      parsed.mentionedUsernames.map((u) =>
        telegramService.resolveUsernameInGroup(u, group.id)
      )
    );

    const unresolved = parsed.mentionedUsernames.filter((_, i) => !resolved[i]);
    if (unresolved.length > 0) {
      await ctx.reply(
        `⚠️ These users are not linked members of this group:\n` +
          unresolved.map((u) => `• @${u}`).join("\n") +
          `\n\nThey need to link their Telegram account on the Splitwise web app.`,
        { parse_mode: "HTML" }
      );
      return;
    }

    // Add mentioned users (sender is already included)
    for (const user of resolved) {
      if (user && !participantIds.includes(user.id)) {
        participantIds.push(user.id);
      }
    }
  } else {
    // No mentions → split with all group members (same behaviour as /add)
    const members = await prisma.groupMember.findMany({
      where: { groupId: group.id },
      select: { userId: true },
    });
    participantIds = members.map((m) => m.userId);
  }

  const perPerson = parseFloat((parsed.amount / participantIds.length).toFixed(2));
  const remainder = parseFloat(
    (parsed.amount - perPerson * participantIds.length).toFixed(2)
  );

  const splits = participantIds.map((userId, i) => ({
    userId,
    amount: i === 0 ? parseFloat((perPerson + remainder).toFixed(2)) : perPerson,
  }));

  const expense = await expensesService.createExpense(group.id, internalUser.id, {
    title: parsed.description,
    amount: parsed.amount,
    paidById: internalUser.id,
    splitType: "EXACT",
    splits,
  });

  await ctx.reply(
    formatExpenseSplit(
      expense,
      group.currency,
      group.name,
      parsed.mentionedUsernames
    ),
    { parse_mode: "HTML" }
  );
}
