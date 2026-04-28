import type { Request, Response, NextFunction } from "express";
import * as usersService from "./users.service.js";
import { ok } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { env } from "../../config/env.js";

export async function searchUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const q = req.query["q"] as string;
    const excludeGroupId = req.query["excludeGroupId"] as string | undefined;
    const users = await usersService.searchUsers(q, req.user!.id, excludeGroupId);
    res.json(ok(users));
  } catch (err) {
    next(err);
  }
}

export async function getUserById(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await usersService.getUserById(req.params["id"] as string);
    res.json(ok(user));
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await usersService.updateProfile(req.user!.id, req.body);
    res.json(ok(user, "Profile updated"));
  } catch (err) {
    next(err);
  }
}

export async function uploadAvatar(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw ApiError.badRequest("No image file provided", "NO_FILE");
    }
    const avatarUrl = `/uploads/${req.file.filename}`;
    const user = await usersService.updateProfile(req.user!.id, { avatarUrl });
    res.json(ok(user, "Avatar updated"));
  } catch (err) {
    next(err);
  }
}

export async function generateTelegramToken(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await usersService.createTelegramLinkToken(
      req.user!.id,
      env.TELEGRAM_BOT_USERNAME
    );
    res.json(ok(result));
  } catch (err) {
    next(err);
  }
}

export async function getTelegramStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const status = await usersService.getTelegramStatus(req.user!.id);
    res.json(ok(status));
  } catch (err) {
    next(err);
  }
}
