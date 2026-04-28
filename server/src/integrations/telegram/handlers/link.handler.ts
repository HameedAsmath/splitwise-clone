import type { CommandContext, Context } from "grammy";
import { prisma } from "../../../../lib/prisma.js";
import * as telegramService from "../telegram.service.js";

export async function linkHandler(ctx: CommandContext<Context>) {
  const chat = ctx.chat;
  const from = ctx.from;

  // Must be used in a group, not in a DM
  if (!chat || chat.type === "private") {
    await ctx.reply(
      "⚠️ The /link command must be used inside a Telegram group, not in a DM.",
      { parse_mode: "HTML" }
    );
    return;
  }

  if (!from) return;

  const telegramId = String(from.id);
  const internalGroupId = ctx.match.trim();

  if (!internalGroupId) {
    await ctx.reply(
      `⚠️ Please provide a Splitwise group ID.\n\n` +
        `Usage: <code>/link &lt;groupId&gt;</code>\n\n` +
        `You can find the group ID in the URL of the group page on the web app.`,
      { parse_mode: "HTML" }
    );
    return;
  }

  // Check sender has a linked account
  const internalUser = await telegramService.resolveUser(telegramId);
  if (!internalUser) {
    await ctx.reply(
      `⚠️ Your Telegram account is not linked to Splitwise yet.\n\n` +
        `Go to your profile page, generate a link code, then send <code>/start &lt;code&gt;</code> to me in a DM.`,
      { parse_mode: "HTML" }
    );
    return;
  }

  // Check sender is a Telegram group admin
  const chatMember = await ctx.getChatMember(from.id);
  if (!["administrator", "creator"].includes(chatMember.status)) {
    await ctx.reply("⛔ Only Telegram group admins can link a group.", {
      parse_mode: "HTML",
    });
    return;
  }

  // Check internal group exists
  const internalGroup = await prisma.group.findUnique({
    where: { id: internalGroupId },
    select: { id: true, name: true },
  });
  if (!internalGroup) {
    await ctx.reply(
      `❌ No Splitwise group found with ID: <code>${internalGroupId}</code>`,
      { parse_mode: "HTML" }
    );
    return;
  }

  // Check sender is an admin of the internal group
  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: internalGroupId, userId: internalUser.id },
    },
  });
  if (!membership || membership.role !== "ADMIN") {
    await ctx.reply(
      "⛔ You must be an admin of the Splitwise group to link it.",
      { parse_mode: "HTML" }
    );
    return;
  }

  await telegramService.linkGroup(
    String(chat.id),
    internalGroupId,
    telegramId
  );

  await ctx.reply(
    `✅ <b>Group linked!</b>\n\n` +
      `This Telegram group is now connected to <b>${internalGroup.name}</b>.\n\n` +
      `Group members can now use /add, /split, /balance, and /settle commands here.`,
    { parse_mode: "HTML" }
  );
}
