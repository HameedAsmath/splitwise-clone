import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import type { JwtPayload } from "../modules/auth/auth.service.js";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies["access_token"] as string | undefined;

  if (!token) {
    return next(ApiError.unauthorized("No access token provided"));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    next(ApiError.unauthorized("Invalid or expired access token"));
  }
}

export function requireGroupMembership(role?: "ADMIN") {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const { prisma } = await import("../../lib/prisma.js");
  const groupId = req.params["groupId"] as string;
  const userId = req.user?.id;

    if (!groupId || !userId) {
      return next(ApiError.forbidden("Access denied"));
    }

    const member = await prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });

    if (!member) {
      return next(ApiError.forbidden("You are not a member of this group"));
    }

    if (role && member.role !== role) {
      return next(ApiError.forbidden("Admin access required"));
    }

    next();
  };
}
