import { prisma } from "../../../lib/prisma.js";
import type { CreateGroupInput, UpdateGroupInput } from "./groups.schema.js";

const memberSelect = {
  id: true,
  role: true,
  joinedAt: true,
  user: { select: { id: true, name: true, email: true, avatarUrl: true } },
};

const groupSelect = {
  id: true,
  name: true,
  description: true,
  currency: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  members: { select: memberSelect },
};

export async function createGroup(data: CreateGroupInput, createdById: string) {
  return prisma.group.create({
    data: {
      name: data.name,
      description: data.description ?? null,
      currency: data.currency ?? "USD",
      createdById,
      members: {
        create: { userId: createdById, role: "ADMIN" },
      },
    },
    select: groupSelect,
  });
}

export async function findGroupsByUserId(userId: string) {
  return prisma.group.findMany({
    where: { members: { some: { userId } } },
    select: groupSelect,
    orderBy: { updatedAt: "desc" },
  });
}

export async function findGroupById(id: string) {
  return prisma.group.findUnique({ where: { id }, select: groupSelect });
}

export async function updateGroup(id: string, data: UpdateGroupInput) {
  return prisma.group.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description ?? null }),
      ...(data.currency !== undefined && { currency: data.currency }),
    },
    select: groupSelect,
  });
}

export async function deleteGroup(id: string) {
  return prisma.group.delete({ where: { id } });
}

export async function findMember(groupId: string, userId: string) {
  return prisma.groupMember.findUnique({
    where: { groupId_userId: { groupId, userId } },
  });
}

export async function addMember(groupId: string, userId: string) {
  return prisma.groupMember.create({
    data: { groupId, userId, role: "MEMBER" },
    select: memberSelect,
  });
}

export async function removeMember(groupId: string, userId: string) {
  return prisma.groupMember.delete({
    where: { groupId_userId: { groupId, userId } },
  });
}

export async function countAdmins(groupId: string) {
  return prisma.groupMember.count({ where: { groupId, role: "ADMIN" } });
}

export async function hasUnsettledBalances(groupId: string): Promise<boolean> {
  const splits = await prisma.expenseSplit.findMany({
    where: {
      expense: { groupId, deletedAt: null },
      isPaid: false,
    },
    include: { expense: { select: { paidById: true } } },
  });
  return splits.some((s) => s.userId !== s.expense.paidById);
}
