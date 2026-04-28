"use client";

import { useState } from "react";
import type { Group, Expense } from "@/types/api";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import { useCreateExpense, useUpdateExpense } from "@/hooks/useExpenses";
import { useAuthStore } from "@/stores/authStore";

type AddExpenseFormProps = {
  group: Group;
  onClose: () => void;
  editingExpense?: Expense;
};

type SplitType = "EQUAL" | "EXACT" | "PERCENTAGE";

export default function AddExpenseForm({
  group,
  onClose,
  editingExpense,
}: AddExpenseFormProps) {
  const userId = useAuthStore((s) => s.user?.id ?? "");
  const createExpense = useCreateExpense(group.id);
  const updateExpense = useUpdateExpense(group.id, editingExpense?.id ?? "");

  const [form, setForm] = useState({
    title: editingExpense?.title ?? "",
    amount: editingExpense ? String(Number(editingExpense.amount)) : "",
    paidById: editingExpense?.paidById ?? userId,
    splitType: (editingExpense?.splitType ?? "EQUAL") as SplitType,
    notes: editingExpense?.notes ?? "",
  });

  const [customSplits, setCustomSplits] = useState<Record<string, string>>(
    editingExpense?.splits
      ? Object.fromEntries(
          editingExpense.splits.map((s) => [
            s.userId,
            String(Number(s.owedAmount)),
          ]),
        )
      : {},
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) return;

    const payload = {
      title: form.title,
      amount,
      paidById: form.paidById,
      splitType: form.splitType,
      notes: form.notes || undefined,
      splits:
        form.splitType !== "EQUAL"
          ? group.members.map((m) => ({
              userId: m.user.id,
              amount: parseFloat(customSplits[m.user.id] ?? "0") || 0,
            }))
          : undefined,
    };

    if (editingExpense) {
      updateExpense.mutate(payload, { onSuccess: onClose });
    } else {
      createExpense.mutate(payload, { onSuccess: onClose });
    }
  };

  const isLoading = createExpense.isPending || updateExpense.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="What was it for?"
        placeholder="Dinner, Uber, Groceries..."
        value={form.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        required
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Amount"
          type="number"
          min="0.01"
          step="0.01"
          placeholder="0.00"
          value={form.amount}
          onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
          required
        />
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-gray-700">
            Paid by
          </label>
          <select
            value={form.paidById}
            onChange={(e) =>
              setForm((f) => ({ ...f, paidById: e.target.value }))
            }
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {group.members.map((m) => (
              <option key={m.user.id} value={m.user.id}>
                {m.user.id === userId ? "You" : m.user.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Split type selector */}
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-gray-700">Split</label>
        <div className="flex gap-2">
          {(["EQUAL", "EXACT", "PERCENTAGE"] as SplitType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setForm((f) => ({ ...f, splitType: type }))}
              className={[
                "flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all",
                form.splitType === type
                  ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                  : "bg-white border-gray-200 text-gray-500 hover:border-gray-300",
              ].join(" ")}
            >
              {type === "EQUAL"
                ? "Equal"
                : type === "EXACT"
                  ? "Exact"
                  : "Percent"}
            </button>
          ))}
        </div>
      </div>

      {/* Custom split inputs */}
      {form.splitType !== "EQUAL" && (
        <div className="space-y-2 bg-gray-50 rounded-xl p-3">
          <p className="text-xs text-gray-500 font-medium">
            {form.splitType === "PERCENTAGE"
              ? "Enter percentages (must total 100)"
              : "Enter exact amounts"}
          </p>
          {group.members.map((m) => (
            <div key={m.user.id} className="flex items-center gap-3">
              <Avatar name={m.user.name} avatarUrl={m.user.avatarUrl} size="xs" />
              <span className="text-sm text-gray-700 flex-1">
                {m.user.id === userId ? "You" : m.user.name}
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={customSplits[m.user.id] ?? ""}
                onChange={(e) =>
                  setCustomSplits((s) => ({
                    ...s,
                    [m.user.id]: e.target.value,
                  }))
                }
                className="w-20 text-right rounded-lg border border-gray-200 px-2 py-1 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder={form.splitType === "PERCENTAGE" ? "0%" : "0.00"}
              />
            </div>
          ))}
        </div>
      )}

      <Input
        label="Notes (optional)"
        placeholder="Add a note..."
        value={form.notes}
        onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
      />

      <div className="flex gap-3 pt-1">
        <Button type="button" variant="secondary" fullWidth onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" fullWidth loading={isLoading}>
          {editingExpense ? "Save changes" : "Add expense"}
        </Button>
      </div>
    </form>
  );
}
