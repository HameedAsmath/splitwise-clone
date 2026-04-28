import type { Request, Response, NextFunction } from "express";
import * as expensesService from "./expenses.service.js";
import { ok } from "../../utils/ApiResponse.js";

function gid(req: Request): string {
  return req.params["groupId"] as string;
}

function eid(req: Request): string {
  return req.params["expenseId"] as string;
}

export async function createExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const expense = await expensesService.createExpense(gid(req), req.user!.id, req.body);
    res.status(201).json(ok(expense, "Expense added"));
  } catch (err) {
    next(err);
  }
}

export async function getGroupExpenses(req: Request, res: Response, next: NextFunction) {
  try {
    const expenses = await expensesService.getGroupExpenses(gid(req));
    res.json(ok(expenses));
  } catch (err) {
    next(err);
  }
}

export async function getExpenseById(req: Request, res: Response, next: NextFunction) {
  try {
    const expense = await expensesService.getExpenseById(eid(req), gid(req));
    res.json(ok(expense));
  } catch (err) {
    next(err);
  }
}

export async function updateExpense(req: Request, res: Response, next: NextFunction) {
  try {
    const expense = await expensesService.updateExpense(eid(req), gid(req), req.user!.id, req.body);
    res.json(ok(expense, "Expense updated"));
  } catch (err) {
    next(err);
  }
}

export async function deleteExpense(req: Request, res: Response, next: NextFunction) {
  try {
    await expensesService.deleteExpense(eid(req), gid(req), req.user!.id);
    res.json(ok(null, "Expense deleted"));
  } catch (err) {
    next(err);
  }
}
