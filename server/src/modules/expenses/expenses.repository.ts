import { prisma } from "../../../lib/prisma.js";

const expenseSelect = {
  id: true,
  title: true,
  amount: true,
  splitType: true,
  category: true,
  notes: true,
  isSettlement: true,
  createdAt: true,
  updatedAt: true,
  groupId: true,
  paidById: true,
  createdById: true,
  paidBy: { select: { id: true, name: true, email: true, avatarUrl: true } },
  createdBy: { select: { id: true, name: true } },
  splits: {
    select: {
      id: true,
      userId: true,
      owedAmount: true,
      isPaid: true,
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
    },
  },
};

type SplitData = { userId: string; owedAmount: number };
type SplitTypeValue = "EQUAL" | "EXACT" | "PERCENTAGE";

type CreateExpenseData = {
  title: string;
  amount: number;
  paidById: string;
  splitType: SplitTypeValue;
  category?: string;
  notes?: string;
  splits: SplitData[];
};

export async function createExpense(
  groupId: string,
  createdById: string,
  data: CreateExpenseData
) {
  return prisma.expense.create({
    data: {
      groupId,
      createdById,
      title: data.title,
      amount: data.amount,
      paidById: data.paidById,
      splitType: data.splitType,
      category: data.category ?? null,
      notes: data.notes ?? null,
      splits: {
        create: data.splits.map((s) => ({
          userId: s.userId,
          owedAmount: s.owedAmount,
        })),
      },
    },
    select: expenseSelect,
  });
}

export async function findExpensesByGroupId(groupId: string) {
  return prisma.expense.findMany({
    where: { groupId, deletedAt: null },
    select: expenseSelect,
    orderBy: { createdAt: "desc" },
  });
}

export async function findExpenseById(id: string) {
  return prisma.expense.findFirst({
    where: { id, deletedAt: null },
    select: expenseSelect,
  });
}

type UpdateExpenseData = {
  title?: string;
  amount?: number;
  paidById?: string;
  splitType?: SplitTypeValue;
  category?: string;
  notes?: string;
  splits?: SplitData[];
};

export async function updateExpense(id: string, data: UpdateExpenseData) {
  const { splits, ...fields } = data;

  return prisma.$transaction(async (tx) => {
    if (splits) {
      await tx.expenseSplit.deleteMany({ where: { expenseId: id } });
      await tx.expenseSplit.createMany({
        data: splits.map((s) => ({ expenseId: id, userId: s.userId, owedAmount: s.owedAmount })),
      });
    }

    return tx.expense.update({
      where: { id },
      data: {
        ...(fields.title !== undefined && { title: fields.title }),
        ...(fields.amount !== undefined && { amount: fields.amount }),
        ...(fields.paidById !== undefined && { paidById: fields.paidById }),
        ...(fields.splitType !== undefined && { splitType: fields.splitType }),
        ...(fields.category !== undefined && { category: fields.category ?? null }),
        ...(fields.notes !== undefined && { notes: fields.notes ?? null }),
      },
      select: expenseSelect,
    });
  });
}

export async function softDeleteExpense(id: string) {
  return prisma.expense.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
