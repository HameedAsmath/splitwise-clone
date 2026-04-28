import { ApiError } from "../../utils/ApiError.js";
import * as usersRepo from "./users.repository.js";
import { generateLinkToken } from "../../integrations/telegram/telegram.service.js";

export async function searchUsers(
  query: string,
  excludeUserId: string,
  excludeGroupId?: string
) {
  if (!query || query.trim().length < 2) {
    throw ApiError.badRequest("Search query must be at least 2 characters");
  }
  return usersRepo.findUsersByEmailSearch(query.trim(), excludeUserId, excludeGroupId);
}

export async function getUserById(id: string) {
  const user = await usersRepo.findUserById(id);
  if (!user) throw ApiError.notFound("User not found", "USER_NOT_FOUND");
  return user;
}

export async function updateProfile(
  userId: string,
  data: Partial<{ name: string; avatarUrl: string }>
) {
  return usersRepo.updateUser(userId, data);
}

/**
 * Generate a short-lived link token so the user can link their Telegram account.
 * Returns the token and a formatted Telegram deep link (if BOT_USERNAME is set).
 */
export async function createTelegramLinkToken(userId: string, botUsername: string | undefined) {
  const token = await generateLinkToken(userId);
  const deepLink = botUsername
    ? `https://t.me/${botUsername}?start=${token}`
    : null;
  return { token, deepLink, expiresInMinutes: 10 };
}

export async function getTelegramStatus(userId: string) {
  return usersRepo.getTelegramStatus(userId);
}
