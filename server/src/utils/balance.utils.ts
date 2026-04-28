export type Debt = {
  from: string;
  fromName: string;
  fromAvatarUrl: string | null;
  to: string;
  toName: string;
  toAvatarUrl: string | null;
  amount: number;
};

type UserMeta = { name: string; avatarUrl: string | null };

export function simplifyDebts(
  netBalances: Record<string, number>,
  usersMap: Record<string, UserMeta>
): Debt[] {
  const creditors: { id: string; amount: number }[] = [];
  const debtors: { id: string; amount: number }[] = [];

  for (const [id, balance] of Object.entries(netBalances)) {
    if (balance > 0.01) creditors.push({ id, amount: balance });
    else if (balance < -0.01) debtors.push({ id, amount: -balance });
  }

  const result: Debt[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    if (!debtor || !creditor) break;

    const settle = Math.min(debtor.amount, creditor.amount);
    const fromMeta = usersMap[debtor.id];
    const toMeta = usersMap[creditor.id];

    result.push({
      from: debtor.id,
      fromName: fromMeta?.name ?? debtor.id,
      fromAvatarUrl: fromMeta?.avatarUrl ?? null,
      to: creditor.id,
      toName: toMeta?.name ?? creditor.id,
      toAvatarUrl: toMeta?.avatarUrl ?? null,
      amount: parseFloat(settle.toFixed(2)),
    });

    debtor.amount -= settle;
    creditor.amount -= settle;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return result;
}

/**
 * Direct pairwise debts without debt simplification.
 * Nets out A→B and B→A flows so only the net direction is shown.
 */
export function computePairwiseDebts(
  splits: { userId: string; owedAmount: number; expense: { paidById: string } }[],
  usersMap: Record<string, UserMeta>
): Debt[] {
  // Build raw pairwise totals: pairwise[debtor][creditor] = totalOwed
  const pairwise: Record<string, Record<string, number>> = {};

  for (const split of splits) {
    const debtor = split.userId;
    const creditor = split.expense.paidById;
    if (debtor === creditor) continue;

    const owed = Number(split.owedAmount);
    if (!pairwise[debtor]) pairwise[debtor] = {};
    pairwise[debtor][creditor] = (pairwise[debtor][creditor] ?? 0) + owed;
  }

  // Net out bidirectional pairs so we only emit one row per pair
  const result: Debt[] = [];
  const seen = new Set<string>();

  for (const [from, tos] of Object.entries(pairwise)) {
    for (const to of Object.keys(tos)) {
      const pairKey = [from, to].sort().join("|");
      if (seen.has(pairKey)) continue;
      seen.add(pairKey);

      const forward = pairwise[from]?.[to] ?? 0;
      const backward = pairwise[to]?.[from] ?? 0;
      const net = parseFloat((forward - backward).toFixed(2));

      if (Math.abs(net) < 0.01) continue;

      const actualFrom = net > 0 ? from : to;
      const actualTo = net > 0 ? to : from;
      const fromMeta = usersMap[actualFrom];
      const toMeta = usersMap[actualTo];

      result.push({
        from: actualFrom,
        fromName: fromMeta?.name ?? actualFrom,
        fromAvatarUrl: fromMeta?.avatarUrl ?? null,
        to: actualTo,
        toName: toMeta?.name ?? actualTo,
        toAvatarUrl: toMeta?.avatarUrl ?? null,
        amount: parseFloat(Math.abs(net).toFixed(2)),
      });
    }
  }

  return result;
}

export function computeNetBalances(
  splits: { userId: string; owedAmount: number; expense: { paidById: string; amount: number } }[]
): Record<string, number> {
  const balances: Record<string, number> = {};

  for (const split of splits) {
    const { userId, owedAmount, expense } = split;
    const paidById = expense.paidById;
    const owed = Number(owedAmount);

    if (userId === paidById) continue;

    balances[userId] = (balances[userId] ?? 0) - owed;
    balances[paidById] = (balances[paidById] ?? 0) + owed;
  }

  return balances;
}
