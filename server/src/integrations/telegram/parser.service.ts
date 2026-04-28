/**
 * Pure command parsing utilities — no side effects, fully testable.
 *
 * All parse functions receive the text AFTER the command prefix
 * (grammy provides this as ctx.match for bot.command() handlers).
 */

export type ParsedAdd = {
  type: "add";
  amount: number;
  description: string;
  paidByUsername: string | null; // @username of payer, null = sender paid
};

export type ParsedSplit = {
  type: "split";
  amount: number;
  description: string;
  mentionedUsernames: string[]; // split only among these + sender; empty = all members
};

export type ParsedSettle = {
  type: "settle";
  targetUsername: string;
  amount: number;
};

/**
 * Parses /add body.
 * Examples:
 *   "500 dinner"           → amount=500, desc="dinner", paidBy=null
 *   "500 dinner @alice"    → amount=500, desc="dinner", paidBy="alice"
 */
export function parseAdd(body: string): ParsedAdd | null {
  if (!body.trim()) return null;

  const mentions = [...body.matchAll(/@(\w+)/g)].map((m) => m[1] ?? "");
  const cleaned = body.replace(/@\w+/g, "").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(\d+(?:\.\d{1,2})?)\s+(.+)$/);

  if (!match) return null;

  const amount = parseFloat(match[1] ?? "0");
  const description = (match[2] ?? "").trim();

  if (isNaN(amount) || amount <= 0 || !description) return null;

  return {
    type: "add",
    amount,
    description,
    paidByUsername: mentions[0] ?? null,
  };
}

/**
 * Parses /split body.
 * Examples:
 *   "1000 rent @alice @bob"  → split 1000 among sender+alice+bob
 *   "500 groceries"          → split 500 among all group members (same as /add)
 */
export function parseSplit(body: string): ParsedSplit | null {
  if (!body.trim()) return null;

  const mentions = [...body.matchAll(/@(\w+)/g)].map((m) => m[1] ?? "");
  const cleaned = body.replace(/@\w+/g, "").replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(\d+(?:\.\d{1,2})?)\s+(.+)$/);

  if (!match) return null;

  const amount = parseFloat(match[1] ?? "0");
  const description = (match[2] ?? "").trim();

  if (isNaN(amount) || amount <= 0 || !description) return null;

  return {
    type: "split",
    amount,
    description,
    mentionedUsernames: mentions,
  };
}

/**
 * Parses /settle body.
 * Example: "@alice 500" → targetUsername="alice", amount=500
 */
export function parseSettle(body: string): ParsedSettle | null {
  const match = body.trim().match(/^@(\w+)\s+(\d+(?:\.\d{1,2})?)$/);
  if (!match) return null;

  const amount = parseFloat(match[2] ?? "0");
  if (isNaN(amount) || amount <= 0) return null;

  return {
    type: "settle",
    targetUsername: match[1] ?? "",
    amount,
  };
}
