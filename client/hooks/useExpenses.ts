"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api, getErrorMessage } from "@/lib/api";
import type { ApiResponse, ActivityItem, Expense, GroupBalances } from "@/types/api";

export function useActivity() {
  return useQuery({
    queryKey: ["activity"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ActivityItem[]>>("/api/activity");
      return data.data;
    },
  });
}

export function useRecordPayment(groupId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { toUserId: string; amount: number }) => {
      const { data } = await api.post(`/api/groups/${groupId}/settle`, input);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses", groupId] });
      qc.invalidateQueries({ queryKey: ["balances", groupId] });
      qc.invalidateQueries({ queryKey: ["balances", "overall"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
      toast.success("Payment recorded!");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useExpenses(groupId: string) {
  return useQuery({
    queryKey: ["expenses", groupId],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Expense[]>>(
        `/api/groups/${groupId}/expenses`
      );
      return data.data;
    },
    enabled: !!groupId,
  });
}

export function useGroupBalances(groupId: string, simplify = true) {
  return useQuery({
    queryKey: ["balances", groupId, simplify],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<GroupBalances>>(
        `/api/groups/${groupId}/balances?simplify=${simplify}`
      );
      return data.data;
    },
    enabled: !!groupId,
  });
}

type CreateExpenseInput = {
  title: string;
  amount: number;
  paidById: string;
  splitType: "EQUAL" | "EXACT" | "PERCENTAGE";
  category?: string;
  notes?: string;
  splits?: { userId: string; amount: number }[];
};

export function useCreateExpense(groupId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateExpenseInput) => {
      const { data } = await api.post<ApiResponse<Expense>>(
        `/api/groups/${groupId}/expenses`,
        input
      );
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses", groupId] });
      qc.invalidateQueries({ queryKey: ["balances", groupId] });
      qc.invalidateQueries({ queryKey: ["balances", "overall"] });
      toast.success("Expense added");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useUpdateExpense(groupId: string, expenseId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: Partial<CreateExpenseInput>) => {
      const { data } = await api.patch<ApiResponse<Expense>>(
        `/api/groups/${groupId}/expenses/${expenseId}`,
        input
      );
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses", groupId] });
      qc.invalidateQueries({ queryKey: ["balances", groupId] });
      toast.success("Expense updated");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

export function useDeleteExpense(groupId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (expenseId: string) => {
      await api.delete(`/api/groups/${groupId}/expenses/${expenseId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses", groupId] });
      qc.invalidateQueries({ queryKey: ["balances", groupId] });
      qc.invalidateQueries({ queryKey: ["balances", "overall"] });
      toast.success("Expense deleted");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
