import { prisma } from "../../../lib/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import { computeNetBalances, computePairwiseDebts, simplifyDebts } from "../../utils/balance.utils.js";

export async function getGroupBalances(groupId: string, simplify = true) {
  const splits = await prisma.expenseSplit.findMany({
    where: { expense: { groupId, deletedAt: null } },
    select: {
      userId: true,
      owedAmount: true,
      expense: { select: { paidById: true, amount: true } },
    },
  });

  const members = await prisma.groupMember.findMany({
    where: { groupId },
    select: { user: { select: { id: true, name: true, avatarUrl: true } } },
  });

  const usersMap = Object.fromEntries(
    members.map((m) => [m.user.id, { name: m.user.name, avatarUrl: m.user.avatarUrl }])
  );
  const netBalances = computeNetBalances(
    splits.map((s) => ({
      userId: s.userId,
      owedAmount: Number(s.owedAmount),
      expense: { paidById: s.expense.paidById, amount: Number(s.expense.amount) },
    }))
  );

  const rawSplits = splits.map((s) => ({
    userId: s.userId,
    owedAmount: Number(s.owedAmount),
    expense: { paidById: s.expense.paidById },
  }));

  const debts = simplify
    ? simplifyDebts(netBalances, usersMap)
    : computePairwiseDebts(rawSplits, usersMap);

  const memberBalances = members.map((m) => ({
    userId: m.user.id,
    name: m.user.name,
    avatarUrl: m.user.avatarUrl,
    netBalance: parseFloat((netBalances[m.user.id] ?? 0).toFixed(2)),
  }));

  return { memberBalances, debts, isSimplified: simplify };
}

export async function getOverallBalances(userId: string) {
  const groups = await prisma.group.findMany({
    where: { members: { some: { userId } } },
    select: { id: true, name: true, currency: true },
  });

  const results = await Promise.all(
    groups.map(async (group) => {
      const { memberBalances, debts } = await getGroupBalances(group.id, true);
      const myBalance = memberBalances.find((b) => b.userId === userId);
      const myDebts = debts.filter((d) => d.from === userId || d.to === userId);
      return {
        group: { id: group.id, name: group.name, currency: group.currency },
        netBalance: myBalance?.netBalance ?? 0,
        debts: myDebts,
      };
    })
  );

  const totalOwed = results.reduce(
    (sum, r) => (r.netBalance < 0 ? sum + Math.abs(r.netBalance) : sum),
    0
  );
  const totalOwedToYou = results.reduce(
    (sum, r) => (r.netBalance > 0 ? sum + r.netBalance : sum),
    0
  );

  return {
    totalOwed: parseFloat(totalOwed.toFixed(2)),
    totalOwedToYou: parseFloat(totalOwedToYou.toFixed(2)),
    groups: results,
  };
}

/**
 * Record a settlement payment.
 * paidById (debtor) pays toUserId (creditor) `amount`.
 * Modelled as: paidById=debtor, split=[{userId: creditor, owedAmount: amount}]
 * This cancels out debtor's negative balance and creditor's positive balance.
 */
export async function recordSettlement(
  groupId: string,
  payerId: string,
  toUserId: string,
  amount: number
) {
  if (payerId === toUserId) {
    throw ApiError.badRequest("Cannot settle with yourself", "INVALID_SETTLEMENT");
  }
  if (amount <= 0) {
    throw ApiError.badRequest("Settlement amount must be positive", "INVALID_AMOUNT");
  }

  const [payerMember, toMember] = await Promise.all([
    prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: payerId } },
    }),
    prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId: toUserId } },
    }),
  ]);

  if (!payerMember) throw ApiError.forbidden("You are not a member of this group");
  if (!toMember) throw ApiError.notFound("Recipient is not a member of this group", "USER_NOT_FOUND");

  const toUser = await prisma.user.findUnique({
    where: { id: toUserId },
    select: { name: true },
  });

  return prisma.expense.create({
    data: {
      groupId,
      paidById: payerId,
      createdById: payerId,
      title: `Payment to ${toUser?.name ?? "member"}`,
      amount,
      splitType: "EXACT",
      isSettlement: true,
      splits: {
        create: [{ userId: toUserId, owedAmount: amount }],
      },
    },
    select: {
      id: true,
      title: true,
      amount: true,
      isSettlement: true,
      createdAt: true,
      paidBy: { select: { id: true, name: true, avatarUrl: true } },
      splits: {
        select: {
          user: { select: { id: true, name: true } },
          owedAmount: true,
        },
      },
    },
  });
}

export async function getActivity(userId: string) {
  const groupIds = await prisma.groupMember
    .findMany({ where: { userId }, select: { groupId: true } })
    .then((rows) => rows.map((r) => r.groupId));

  if (groupIds.length === 0) return [];

  const expenses = await prisma.expense.findMany({
    where: {
      groupId: { in: groupIds },
      deletedAt: null,
    },
    select: {
      id: true,
      title: true,
      amount: true,
      isSettlement: true,
      createdAt: true,
      groupId: true,
      group: { select: { id: true, name: true, currency: true } },
      paidBy: { select: { id: true, name: true, avatarUrl: true } },
      createdBy: { select: { id: true, name: true } },
      splits: {
        select: {
          userId: true,
          owedAmount: true,
          user: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return expenses.map((e) => {
    const myShare = e.splits.find((s) => s.userId === userId);
    const iPaid = e.paidBy.id === userId;

    let label: string;
    if (e.isSettlement) {
      const recipient = e.splits[0]?.user.name ?? "someone";
      if (iPaid) {
        label = `You paid ${recipient}`;
      } else if (myShare) {
        label = `${e.paidBy.name} paid you`;
      } else {
        label = `${e.paidBy.name} recorded a payment`;
      }
    } else if (iPaid) {
      label = `You paid for ${e.title}`;
    } else if (myShare) {
      label = `${e.paidBy.name} paid for ${e.title}`;
    } else {
      label = `${e.paidBy.name} added ${e.title}`;
    }

    return {
      id: e.id,
      title: e.title,
      label,
      amount: Number(e.amount),
      currency: e.group.currency,
      isSettlement: e.isSettlement,
      myShare: myShare ? Number(myShare.owedAmount) : null,
      iPaid,
      group: e.group,
      paidBy: e.paidBy,
      createdAt: e.createdAt,
    };
  });
}
