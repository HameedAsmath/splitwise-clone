import { z } from "zod";

const splitItemSchema = z.object({
  userId: z.string().uuid(),
  amount: z.number().positive("Split amount must be positive"),
});

export const createExpenseSchema = z
  .object({
    title: z.string().min(1, "Title is required").max(200),
    amount: z.number().positive("Amount must be positive"),
    paidById: z.string().uuid("Invalid payer ID"),
    splitType: z.enum(["EQUAL", "EXACT", "PERCENTAGE"]).default("EQUAL"),
    category: z.string().max(50).optional(),
    notes: z.string().max(500).optional(),
    splits: z.array(splitItemSchema).min(1, "At least one split is required").optional(),
  })
  .refine(
    (data) => {
      if (data.splitType !== "EQUAL" && (!data.splits || data.splits.length === 0)) {
        return false;
      }
      return true;
    },
    { message: "Splits are required for EXACT and PERCENTAGE split types", path: ["splits"] }
  )
  .refine(
    (data) => {
      if (data.splitType === "PERCENTAGE" && data.splits) {
        const total = data.splits.reduce((sum, s) => sum + s.amount, 0);
        return Math.abs(total - 100) < 0.01;
      }
      return true;
    },
    { message: "Percentages must sum to 100", path: ["splits"] }
  )
  .refine(
    (data) => {
      if (data.splitType === "EXACT" && data.splits) {
        const total = data.splits.reduce((sum, s) => sum + s.amount, 0);
        return Math.abs(total - data.amount) < 0.01;
      }
      return true;
    },
    { message: "Exact split amounts must sum to the total expense amount", path: ["splits"] }
  );

// Defined separately (not via .partial()) since Zod v4 forbids .partial() on schemas with refinements
export const updateExpenseSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  amount: z.number().positive().optional(),
  paidById: z.string().uuid().optional(),
  splitType: z.enum(["EQUAL", "EXACT", "PERCENTAGE"]).optional(),
  category: z.string().max(50).optional(),
  notes: z.string().max(500).optional(),
  splits: z.array(splitItemSchema).optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
