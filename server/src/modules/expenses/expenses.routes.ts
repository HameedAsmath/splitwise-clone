import { Router } from "express";
import { requireGroupMembership } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { createExpenseSchema, updateExpenseSchema } from "./expenses.schema.js";
import * as expensesController from "./expenses.controller.js";

// Mounted under /api/groups/:groupId/expenses — requireAuth is on parent router
const router = Router({ mergeParams: true });

router.use(requireGroupMembership());

router.get("/", expensesController.getGroupExpenses);
router.post("/", validate(createExpenseSchema), expensesController.createExpense);
router.get("/:expenseId", expensesController.getExpenseById);
router.patch("/:expenseId", validate(updateExpenseSchema), expensesController.updateExpense);
router.delete("/:expenseId", expensesController.deleteExpense);

export default router;
