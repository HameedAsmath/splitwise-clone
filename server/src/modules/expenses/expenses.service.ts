import { prisma } from "../../../lib/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import * as expensesRepo from "./expenses.repository.js";
import type { CreateExpenseInput, UpdateExpenseInput } from "./expenses.schema.js";

type SplitTypeValue = "EQUAL" | "EXACT" | "PERCENTAGE";
type SplitData = { userId: string; owedAmount: number };

function computeEqualSplits(amount: number, memberIds: string[]): SplitData[] {
  const base = Math.floor((amount * 100) / memberIds.length) / 100;
  const remainder = parseFloat((amount - base * memberIds.length).toFixed(2));

  return memberIds.map((userId, i) => ({
    userId,
    owedAmount: i === 0 ? parseFloat((base + remainder).toFixed(2)) : base,
  }));
}

function computePercentageSplits(
  amount: number,
  splits: { userId: string; amount: number }[]
): SplitData[] {
  return splits.map((s) => ({
    userId: s.userId,
    owedAmount: parseFloat(((amount * s.amount) / 100).toFixed(2)),
  }));
}

async function resolveGroupMembers(groupId: string): Promise<string[]> {
  const members = await prisma.groupMember.findMany({
    where: { groupId },
    select: { userId: true },
  });
  return members.map((m) => m.userId);
}

async function assertMembersInGroup(groupId: string, userIds: string[]) {
  const memberIds = await resolveGroupMembers(groupId);
  const nonMembers = userIds.filter((id) => !memberIds.includes(id));
  if (nonMembers.length > 0) {
    throw ApiError.badRequest("Some users in the split are not group members", "INVALID_SPLIT_MEMBERS");
  }
}

export async function createExpense(
  groupId: string,
  createdById: string,
  input: CreateExpenseInput
) {
  const memberIds = await resolveGroupMembers(groupId);

  if (!memberIds.includes(input.paidById)) {
    throw ApiError.badRequest("Payer must be a member of the group", "INVALID_PAYER");
  }

  const splitType: SplitTypeValue = input.splitType ?? "EQUAL";
  let splits: SplitData[];

  if (splitType === "EQUAL") {
    splits = computeEqualSplits(input.amount, memberIds);
  } else if (splitType === "PERCENTAGE") {
    await assertMembersInGroup(groupId, input.splits!.map((s) => s.userId));
    splits = computePercentageSplits(input.amount, input.splits!);
  } else {
    await assertMembersInGroup(groupId, input.splits!.map((s) => s.userId));
    splits = input.splits!.map((s) => ({ userId: s.userId, owedAmount: s.amount }));
  }

  return expensesRepo.createExpense(groupId, createdById, {
    title: input.title,
    amount: input.amount,
    paidById: input.paidById,
    splitType,
    ...(input.category !== undefined && { category: input.category }),
    ...(input.notes !== undefined && { notes: input.notes }),
    splits,
  });
}

export async function getGroupExpenses(groupId: string) {
  return expensesRepo.findExpensesByGroupId(groupId);
}

export async function getExpenseById(expenseId: string, groupId: string) {
  const expense = await expensesRepo.findExpenseById(expenseId);
  if (!expense || expense.groupId !== groupId) {
    throw ApiError.notFound("Expense not found", "EXPENSE_NOT_FOUND");
  }
  return expense;
}

export async function updateExpense(
  expenseId: string,
  groupId: string,
  requesterId: string,
  input: UpdateExpenseInput
) {
  const expense = await getExpenseById(expenseId, groupId);

  const member = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: requesterId } },
  });

  if (expense.createdById !== requesterId && member?.role !== "ADMIN") {
    throw ApiError.forbidden("Only the expense creator or group admin can edit this expense");
  }

  const memberIds = await resolveGroupMembers(groupId);
  let splits: SplitData[] | undefined;
  const splitType: SplitTypeValue = (input.splitType as SplitTypeValue | undefined) ?? expense.splitType;
  const amount = input.amount ?? Number(expense.amount);

  if (input.splits !== undefined || input.amount !== undefined || input.splitType !== undefined) {
    if (splitType === "EQUAL") {
      splits = computeEqualSplits(amount, memberIds);
    } else if (splitType === "PERCENTAGE" && input.splits) {
      splits = computePercentageSplits(amount, input.splits);
    } else if (splitType === "EXACT" && input.splits) {
      splits = input.splits.map((s) => ({ userId: s.userId, owedAmount: s.amount }));
    }
  }

  return expensesRepo.updateExpense(expenseId, {
    ...(input.title !== undefined && { title: input.title }),
    ...(input.amount !== undefined && { amount: input.amount }),
    ...(input.paidById !== undefined && { paidById: input.paidById }),
    ...(input.splitType !== undefined && { splitType: input.splitType as SplitTypeValue }),
    ...(input.category !== undefined && { category: input.category }),
    ...(input.notes !== undefined && { notes: input.notes }),
    ...(splits !== undefined && { splits }),
  });
}

export async function deleteExpense(
  expenseId: string,
  groupId: string,
  requesterId: string
) {
  const expense = await getExpenseById(expenseId, groupId);

  const member = await prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId: requesterId } },
  });

  if (expense.createdById !== requesterId && member?.role !== "ADMIN") {
    throw ApiError.forbidden("Only the expense creator or group admin can delete this expense");
  }

  await expensesRepo.softDeleteExpense(expenseId);
}
