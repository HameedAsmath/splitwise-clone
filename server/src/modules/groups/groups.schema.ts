import { z } from "zod";

export const createGroupSchema = z.object({
  name: z.string().min(2, "Group name must be at least 2 characters").max(100),
  description: z.string().max(500).optional(),
  currency: z.string().length(3, "Currency must be a 3-letter code").default("USD"),
});

export const updateGroupSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  currency: z.string().length(3).optional(),
});

export const addMemberSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
