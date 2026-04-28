"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import { useRecordPayment } from "@/hooks/useExpenses";
import { formatCurrency } from "@/utils/format";
import type { Debt } from "@/types/api";

type SettleModalProps = {
  open: boolean;
  onClose: () => void;
  groupId: string;
  currency: string;
  debts: Debt[];
  currentUserId: string;
};

export default function SettleModal({
  open,
  onClose,
  groupId,
  currency,
  debts,
  currentUserId,
}: SettleModalProps) {
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>(
    {},
  );
  const recordPayment = useRecordPayment(groupId);

  // Debts where current user is the debtor (they owe someone)
  const myDebts = (debts ?? []).filter((d) => d.from === currentUserId);

  const handleSettle = (toUserId: string, suggestedAmount: number) => {
    const raw = customAmounts[toUserId];
    const amount = raw ? parseFloat(raw) : suggestedAmount;
    if (isNaN(amount) || amount <= 0) return;

    recordPayment.mutate({ toUserId, amount }, { onSuccess: onClose });
  };

  return (
    <Modal open={open} onClose={onClose} title="Record a payment" size="md">
      {myDebts?.length === 0 ? (
        <div className="text-center py-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
              <CheckCircle2 size={32} className="text-emerald-500" />
            </div>
            <p className="text-sm font-medium text-gray-700">
              You don&apos;t owe anyone in this group!
            </p>
            <p className="text-xs text-gray-400">
              All your balances are settled.
            </p>
          </motion.div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-gray-500">
            Select a person and confirm the amount you&apos;re paying them.
          </p>

          {myDebts?.map((debt) => (
            <motion.div
              key={debt.to}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="border border-gray-100 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center gap-3">
                <Avatar
                  name={debt.toName}
                  avatarUrl={debt.toAvatarUrl}
                  size="sm"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">
                    You owe {debt.toName}
                  </p>
                  <p className="text-xs text-gray-400">
                    Suggested: {formatCurrency(debt.amount, currency)}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 items-center">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                    {currency === "INR" ? "₹" : "$"}
                  </span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder={debt.amount.toFixed(2)}
                    value={customAmounts[debt.to] ?? ""}
                    onChange={(e) =>
                      setCustomAmounts((prev) => ({
                        ...prev,
                        [debt.to]: e.target.value,
                      }))
                    }
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => handleSettle(debt.to, debt.amount)}
                  loading={recordPayment.isPending}
                >
                  Record payment
                </Button>
              </div>
            </motion.div>
          ))}

          <p className="text-xs text-gray-400 pt-1">
            Recording a payment updates all balances instantly. The other person
            will see it too.
          </p>
        </div>
      )}
    </Modal>
  );
}
