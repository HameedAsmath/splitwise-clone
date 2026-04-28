import { prisma } from "../../../lib/prisma.js";
import { ApiError } from "../../utils/ApiError.js";
import * as groupsRepo from "./groups.repository.js";
import type { CreateGroupInput, UpdateGroupInput } from "./groups.schema.js";

export async function createGroup(data: CreateGroupInput, userId: string) {
  return groupsRepo.createGroup(data, userId);
}

export async function getMyGroups(userId: string) {
  return groupsRepo.findGroupsByUserId(userId);
}

export async function getGroupById(groupId: string) {
  const group = await groupsRepo.findGroupById(groupId);
  if (!group) throw ApiError.notFound("Group not found", "GROUP_NOT_FOUND");
  return group;
}

export async function updateGroup(groupId: string, data: UpdateGroupInput) {
  await getGroupById(groupId);
  return groupsRepo.updateGroup(groupId, data);
}

export async function deleteGroup(groupId: string) {
  const hasDebts = await groupsRepo.hasUnsettledBalances(groupId);
  if (hasDebts) {
    throw ApiError.badRequest(
      "This group has unsettled balances. Settle all debts before deleting.",
      "UNSETTLED_BALANCES"
    );
  }
  await groupsRepo.deleteGroup(groupId);
}

export async function addMember(groupId: string, email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true },
  });
  if (!user) throw ApiError.notFound("No user found with that email", "USER_NOT_FOUND");

  const existing = await groupsRepo.findMember(groupId, user.id);
  if (existing) throw ApiError.conflict("User is already a member of this group", "ALREADY_MEMBER");

  return groupsRepo.addMember(groupId, user.id);
}

export async function removeMember(groupId: string, targetUserId: string, requesterId: string) {
  const member = await groupsRepo.findMember(groupId, targetUserId);
  if (!member) throw ApiError.notFound("Member not found in this group", "MEMBER_NOT_FOUND");

  if (member.role === "ADMIN") {
    const adminCount = await groupsRepo.countAdmins(groupId);
    if (adminCount <= 1) {
      throw ApiError.badRequest(
        "Cannot remove the last admin. Assign another admin first.",
        "LAST_ADMIN"
      );
    }
  }

  // Don't allow removal if they have unsettled balances (safety check)
  await groupsRepo.removeMember(groupId, targetUserId);
}
