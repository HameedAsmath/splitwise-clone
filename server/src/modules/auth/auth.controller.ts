import type { Request, Response, NextFunction } from "express";
import * as authService from "./auth.service.js";
import { ok } from "../../utils/ApiResponse.js";
import { env } from "../../config/env.js";

const COOKIE_OPTS = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
};

const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000;
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

export async function signup(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, accessToken, refreshToken } = await authService.signup(req.body);
    res
      .cookie("access_token", accessToken, { ...COOKIE_OPTS, maxAge: ACCESS_TOKEN_MAX_AGE })
      .cookie("refresh_token", refreshToken, { ...COOKIE_OPTS, maxAge: REFRESH_TOKEN_MAX_AGE })
      .status(201)
      .json(ok(user, "Account created successfully"));
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body);
    res
      .cookie("access_token", accessToken, { ...COOKIE_OPTS, maxAge: ACCESS_TOKEN_MAX_AGE })
      .cookie("refresh_token", refreshToken, { ...COOKIE_OPTS, maxAge: REFRESH_TOKEN_MAX_AGE })
      .json(ok(user, "Logged in successfully"));
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const refreshToken = req.cookies["refresh_token"] as string | undefined;
    if (refreshToken) await authService.logout(refreshToken);
    res
      .clearCookie("access_token", COOKIE_OPTS)
      .clearCookie("refresh_token", COOKIE_OPTS)
      .json(ok(null, "Logged out successfully"));
  } catch (err) {
    next(err);
  }
}

export async function refreshToken(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies["refresh_token"] as string | undefined;
    if (!token) {
      res.status(401).json({ success: false, error: { code: "NO_REFRESH_TOKEN", message: "No refresh token" } });
      return;
    }
    const { accessToken, refreshToken: newRefresh } = await authService.refresh(token);
    res
      .cookie("access_token", accessToken, { ...COOKIE_OPTS, maxAge: ACCESS_TOKEN_MAX_AGE })
      .cookie("refresh_token", newRefresh, { ...COOKIE_OPTS, maxAge: REFRESH_TOKEN_MAX_AGE })
      .json(ok(null, "Token refreshed"));
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getMe(req.user!.id);
    res.json(ok(user));
  } catch (err) {
    next(err);
  }
}
