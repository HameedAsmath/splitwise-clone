/**
 * Telegram message formatter using HTML parse_mode.
 * All user-supplied strings must go through esc() to prevent HTML injection.
 */

function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

type Numeric = { toString(): string } | string | number;
type Split = { user: { name: string }; owedAmount: Numeric };
type Expense = {
  title: string;
  amount: Numeric;
  paidBy: { name: string };
  splits: Split[];
};

type Debt = {
  fromName: string;
  toName: string;
  amount: number;
};

export function formatExpenseAdded(
  expense: Expense,
  currency: string,
  groupName: string
): string {
  const splitLines = expense.splits
    .map((s) => `  • ${esc(s.user.name)}: <b>${currency} ${parseFloat(String(s.owedAmount)).toFixed(2)}</b>`)
    .join("\n");

  return (
    `✅ <b>Expense Added</b> — <i>${esc(groupName)}</i>\n\n` +
    `📝 ${esc(expense.title)}\n` +
    `💰 <b>${currency} ${parseFloat(String(expense.amount)).toFixed(2)}</b> paid by <b>${esc(expense.paidBy.name)}</b>\n\n` +
    `<b>Split equally:</b>\n${splitLines}`
  );
}

export function formatExpenseSplit(
  expense: Expense,
  currency: string,
  groupName: string,
  participants: string[]
): string {
  const splitLines = expense.splits
    .map((s) => `  • ${esc(s.user.name)}: <b>${currency} ${parseFloat(String(s.owedAmount)).toFixed(2)}</b>`)
    .join("\n");

  const who =
    participants.length > 0
      ? participants.map((u) => `@${esc(u)}`).join(", ")
      : "all members";

  return (
    `✅ <b>Expense Split</b> — <i>${esc(groupName)}</i>\n\n` +
    `📝 ${esc(expense.title)}\n` +
    `💰 <b>${currency} ${parseFloat(String(expense.amount)).toFixed(2)}</b> paid by <b>${esc(expense.paidBy.name)}</b>\n` +
    `👥 Split among: ${who}\n\n` +
    `<b>Amounts owed:</b>\n${splitLines}`
  );
}

export function formatBalances(
  debts: Debt[],
  currency: string,
  groupName: string,
  currentUserId: string,
  userNamesById: Record<string, string>
): string {
  if (debts.length === 0) {
    return `🎉 <b>${esc(groupName)}</b>\n\nAll settled up! No outstanding debts.`;
  }

  const lines = debts.map((d) => {
    const arrow = "→";
    return `  <b>${esc(d.fromName)}</b> ${arrow} <b>${esc(d.toName)}</b>: ${currency} ${d.amount.toFixed(2)}`;
  });

  const myDebts = debts.filter(
    (d) =>
      (userNamesById[currentUserId] &&
        d.fromName === userNamesById[currentUserId]) ||
      d.toName === userNamesById[currentUserId]
  );

  let mySection = "";
  if (myDebts.length > 0) {
    const myLines = myDebts.map((d) => {
      const isDebtor = d.fromName === userNamesById[currentUserId];
      return isDebtor
        ? `  💸 You owe <b>${esc(d.toName)}</b>: ${currency} ${d.amount.toFixed(2)}`
        : `  💰 <b>${esc(d.fromName)}</b> owes you: ${currency} ${d.amount.toFixed(2)}`;
    });
    mySection = `\n\n<b>Your balances:</b>\n${myLines.join("\n")}`;
  }

  return (
    `📊 <b>Balances — ${esc(groupName)}</b>\n\n` +
    lines.join("\n") +
    mySection
  );
}

export function formatSettlementRecorded(
  payerName: string,
  recipientName: string,
  amount: number,
  currency: string
): string {
  return (
    `✅ <b>Payment Recorded</b>\n\n` +
    `<b>${esc(payerName)}</b> paid <b>${esc(recipientName)}</b> ` +
    `<b>${currency} ${amount.toFixed(2)}</b>`
  );
}

export function formatHelp(): string {
  return (
    `🤖 <b>Splitwise Bot — Commands</b>\n\n` +
    `<b>In groups:</b>\n` +
    `/add &lt;amount&gt; &lt;description&gt;\n` +
    `  <i>Add expense, split equally with all members</i>\n` +
    `  e.g. <code>/add 500 dinner</code>\n` +
    `  e.g. <code>/add 500 dinner @alice</code> (alice paid)\n\n` +
    `/split &lt;amount&gt; &lt;description&gt; @user1 @user2\n` +
    `  <i>Split with specific people only</i>\n` +
    `  e.g. <code>/split 1000 rent @alice @bob</code>\n\n` +
    `/balance\n` +
    `  <i>View current group balances</i>\n\n` +
    `/settle @username &lt;amount&gt;\n` +
    `  <i>Record a payment you made</i>\n` +
    `  e.g. <code>/settle @alice 500</code>\n\n` +
    `<b>In DM with bot:</b>\n` +
    `/start &lt;code&gt;\n` +
    `  <i>Link your Splitwise account using a code from your profile page</i>\n\n` +
    `/link &lt;groupId&gt;\n` +
    `  <i>Link this Telegram group to a Splitwise group (admins only)</i>`
  );
}

export function formatNotLinkedUser(): string {
  return (
    `⚠️ <b>Account not linked</b>\n\n` +
    `Your Telegram account is not connected to Splitwise yet.\n\n` +
    `<b>To link your account:</b>\n` +
    `1. Go to your Splitwise profile page\n` +
    `2. Click <b>"Link Telegram"</b> to generate a code\n` +
    `3. Send me the code in a DM: <code>/start &lt;your-code&gt;</code>`
  );
}

export function formatNotLinkedGroup(): string {
  return (
    `⚠️ <b>Group not linked</b>\n\n` +
    `This Telegram group is not connected to a Splitwise group yet.\n\n` +
    `A Splitwise group admin should run:\n` +
    `<code>/link &lt;splitwise-group-id&gt;</code>\n\n` +
    `You can find the group ID in the URL on the Splitwise web app.`
  );
}
