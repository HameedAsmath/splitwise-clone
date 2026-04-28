import { prisma } from "../../../lib/prisma.js";

export async function findUsersByEmailSearch(
  query: string,
  excludeUserId: string,
  excludeGroupId?: string
) {
  return prisma.user.findMany({
    where: {
      OR: [
        { email: { contains: query, mode: "insensitive" } },
        { name: { contains: query, mode: "insensitive" } },
      ],
      id: { not: excludeUserId },
      // If excludeGroupId is provided, filter out users already in that group
      ...(excludeGroupId && {
        groupMemberships: { none: { groupId: excludeGroupId } },
      }),
    },
    select: { id: true, name: true, email: true, avatarUrl: true },
    take: 8,
  });
}

export async function findUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true },
  });
}

export async function updateUser(
  id: string,
  data: Partial<{ name: string; avatarUrl: string }>
) {
  return prisma.user.update({
    where: { id },
    data,
    select: { id: true, name: true, email: true, avatarUrl: true, updatedAt: true },
  });
}

export async function getTelegramStatus(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { telegramId: true, telegramUsername: true },
  });
  return {
    linked: !!user?.telegramId,
    telegramUsername: user?.telegramUsername ?? null,
  };
}
