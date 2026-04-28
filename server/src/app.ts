import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { env } from "./config/env.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

import authRoutes from "./modules/auth/auth.routes.js";
import usersRoutes from "./modules/users/users.routes.js";
import groupsRoutes from "./modules/groups/groups.routes.js";
import expensesRoutes from "./modules/expenses/expenses.routes.js";
import balancesRoutes from "./modules/balances/balances.routes.js";
import telegramRoutes from "./integrations/telegram/telegram.routes.js";
import { requireAuth } from "./middleware/auth.middleware.js";

const app = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Serve uploaded avatars publicly — __dirname is server/src, uploads is server/uploads
app.use("/uploads", express.static(join(__dirname, "../uploads")));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/groups", groupsRoutes);

// Nest expenses and balances under groups with auth
app.use("/api/groups/:groupId/expenses", requireAuth, expensesRoutes);
app.use("/api/groups/:groupId", requireAuth, balancesRoutes);

// Overall balances + activity (user-scoped)
app.get("/api/users/me/balances", requireAuth, async (req, res, next) => {
  const { getOverallBalances } = await import("./modules/balances/balances.service.js");
  try {
    const balances = await getOverallBalances(req.user!.id);
    const { ok } = await import("./utils/ApiResponse.js");
    res.json(ok(balances));
  } catch (err) {
    next(err);
  }
});

app.get("/api/activity", requireAuth, async (req, res, next) => {
  const { getActivity } = await import("./modules/balances/balances.service.js");
  try {
    const { ok } = await import("./utils/ApiResponse.js");
    res.json(ok(await getActivity(req.user!.id)));
  } catch (err) {
    next(err);
  }
});

// Telegram webhook (unauthenticated — grammy verifies the Telegram secret internally)
app.use("/integrations/telegram", telegramRoutes);

app.use(errorMiddleware);

export default app;
