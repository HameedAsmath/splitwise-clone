"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Pencil, Trash2, ChevronDown, ArrowRightLeft } from "lucide-react";
import type { Expense } from "@/types/api";
import { formatCurrency, formatRelativeTime } from "@/utils/format";
import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { useDeleteExpense } from "@/hooks/useExpenses";
import { useAuthStore } from "@/stores/authStore";

type ExpenseItemProps = {
  expense: Expense;
  groupId: string;
  currency: string;
  onEdit?: (expense: Expense) => void;
};

export default function ExpenseItem({ expense, groupId, currency, onEdit }: ExpenseItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteExpense = useDeleteExpense(groupId);
  const userId = useAuthStore((s) => s.user?.id);

  const canModify = expense.createdById === userId;
  const totalAmount = Number(expense.amount);

  return (
    <>
      <motion.div
        layout
        className="bg-white rounded-xl border border-gray-100 overflow-hidden"
      >
        <div
          className={[
            "flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors",
            expense.isSettlement ? "bg-emerald-50/40" : "",
          ].join(" ")}
          onClick={() => setExpanded((v) => !v)}
        >
          {expense.isSettlement ? (
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <ArrowRightLeft size={15} className="text-emerald-600" />
            </div>
          ) : (
            <Avatar name={expense.paidBy.name} avatarUrl={expense.paidBy.avatarUrl} size="sm" />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-gray-900 truncate">{expense.title}</p>
              {expense.isSettlement && (
                <span className="text-xs px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-medium shrink-0">
                  Payment
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400">
              {expense.isSettlement ? (
                <>
                  <span className="text-gray-600">
                    {expense.paidBy.id === userId ? "You" : expense.paidBy.name}
                  </span>{" "}
                  recorded a payment · {formatRelativeTime(expense.createdAt)}
                </>
              ) : (
                <>
                  Paid by{" "}
                  <span className="text-gray-600">
                    {expense.paidBy.id === userId ? "you" : expense.paidBy.name}
                  </span>{" "}
                  · {formatRelativeTime(expense.createdAt)}
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`text-sm font-bold ${expense.isSettlement ? "text-emerald-600" : "text-gray-900"}`}>
              {formatCurrency(totalAmount, currency)}
            </span>
            <motion.div
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown size={16} className="text-gray-400" />
            </motion.div>
          </div>
        </div>

        <motion.div
          initial={false}
          animate={{ height: expanded ? "auto" : 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <div className="px-4 pb-3 border-t border-gray-50">
            <p className="text-xs font-medium text-gray-500 mt-3 mb-2">Split details</p>
            <div className="space-y-1.5">
              {expense.splits.map((split) => (
                <div key={split.id} className="flex items-center gap-2">
                  <Avatar name={split.user.name} avatarUrl={split.user.avatarUrl} size="xs" />
                  <span className="text-xs text-gray-600 flex-1">
                    {split.user.id === userId ? "You" : split.user.name}
                  </span>
                  <span className="text-xs font-medium text-gray-800">
                    {formatCurrency(Number(split.owedAmount), currency)}
                  </span>
                </div>
              ))}
            </div>

            {canModify && (
              <div className="flex gap-2 mt-3 pt-3 border-t border-gray-50">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit?.(expense);
                  }}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-blue-500 transition-colors px-2 py-1 rounded hover:bg-blue-50"
                >
                  <Pencil size={13} />
                  Edit
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDelete(true);
                  }}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-500 transition-colors px-2 py-1 rounded hover:bg-red-50"
                >
                  <Trash2 size={13} />
                  Delete
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() =>
          deleteExpense.mutate(expense.id, { onSuccess: () => setConfirmDelete(false) })
        }
        loading={deleteExpense.isPending}
        title="Delete expense"
        description={`Are you sure you want to delete "${expense.title}"? This will update all balances.`}
        confirmLabel="Delete"
      />
    </>
  );
}
