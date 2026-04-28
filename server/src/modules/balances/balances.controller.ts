import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import * as balancesService from "./balances.service.js";
import { ok } from "../../utils/ApiResponse.js";

const settleSchema = z.object({
  toUserId: z.string().uuid("Invalid recipient ID"),
  amount: z.number().positive("Amount must be positive"),
});

export async function getGroupBalances(req: Request, res: Response, next: NextFunction) {
  try {
    const simplify = req.query["simplify"] !== "false";
    const balances = await balancesService.getGroupBalances(req.params["groupId"] as string, simplify);
    res.json(ok(balances));
  } catch (err) {
    next(err);
  }
}

export async function getOverallBalances(req: Request, res: Response, next: NextFunction) {
  try {
    const balances = await balancesService.getOverallBalances(req.user!.id);
    res.json(ok(balances));
  } catch (err) {
    next(err);
  }
}

export async function recordSettlement(req: Request, res: Response, next: NextFunction) {
  try {
    const { toUserId, amount } = settleSchema.parse(req.body);
    const settlement = await balancesService.recordSettlement(
      req.params["groupId"] as string,
      req.user!.id,
      toUserId,
      amount
    );
    res.status(201).json(ok(settlement, "Payment recorded successfully"));
  } catch (err) {
    next(err);
  }
}

export async function getActivity(req: Request, res: Response, next: NextFunction) {
  try {
    const activity = await balancesService.getActivity(req.user!.id);
    res.json(ok(activity));
  } catch (err) {
    next(err);
  }
}
