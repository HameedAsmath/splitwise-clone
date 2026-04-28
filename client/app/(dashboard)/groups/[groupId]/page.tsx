"use client";

import { use, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Users,
  ArrowLeft,
  Settings,
  TrendingDown,
  TrendingUp,
  HandCoins,
} from "lucide-react";
import Link from "next/link";
import { useGroup } from "@/hooks/useGroups";
import { useExpenses, useGroupBalances } from "@/hooks/useExpenses";
import { useAuthStore } from "@/stores/authStore";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Avatar from "@/components/ui/Avatar";
import ExpenseItem from "@/components/expenses/ExpenseItem";
import AddExpenseForm from "@/components/expenses/AddExpenseForm";
import SettleModal from "@/components/expenses/SettleModal";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { formatCurrency } from "@/utils/format";
import type { Expense } from "@/types/api";

type Props = { params: Promise<{ groupId: string }> };

export default function GroupDetailPage({ params }: Props) {
  const { groupId } = use(params);
  const [addExpenseOpen, setAddExpenseOpen] = useState(false);
  const [settleOpen, setSettleOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [activeTab, setActiveTab] = useState<"expenses" | "balances">(
    "expenses",
  );
  const [simplifyDebts, setSimplifyDebts] = useState(true);

  const userId = useAuthStore((s) => s.user?.id);
  const { data: group, isLoading: groupLoading } = useGroup(groupId);
  const { data: expenses, isLoading: expensesLoading } = useExpenses(groupId);
  const { data: balances } = useGroupBalances(groupId, simplifyDebts);

  const myBalance = balances?.memberBalances.find((b) => b.userId === userId);

  if (groupLoading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!group) return null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/groups"
          className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900">{group.name}</h1>
          {group.description && (
            <p className="text-sm text-gray-500 truncate">
              {group.description}
            </p>
          )}
        </div>
        <Link
          href={`/groups/${groupId}/settings`}
          className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
        >
          <Settings size={18} />
        </Link>
      </div>

      {/* Members strip */}
      <div className="flex items-center gap-3 bg-white rounded-xl border border-gray-100 px-4 py-3">
        <div className="flex -space-x-2">
          {group.members.slice(0, 5).map((m) => (
            <Avatar
              key={m.id}
              name={m.user.name}
              avatarUrl={m.user.avatarUrl}
              size="sm"
            />
          ))}
          {group.members.length > 5 && (
            <div className="w-8 h-8 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-xs text-gray-500 font-medium">
              +{group.members.length - 5}
            </div>
          )}
        </div>
        <span className="text-sm text-gray-500">
          {group.members.length} member{group.members.length !== 1 ? "s" : ""}
        </span>

        {myBalance !== undefined && (
          <div className="ml-auto flex items-center gap-1.5">
            {myBalance.netBalance > 0.01 ? (
              <>
                <TrendingUp size={15} className="text-emerald-500" />
                <span className="text-sm font-semibold text-emerald-600">
                  +{formatCurrency(myBalance.netBalance, group.currency)}
                </span>
              </>
            ) : myBalance.netBalance < -0.01 ? (
              <>
                <TrendingDown size={15} className="text-red-500" />
                <span className="text-sm font-semibold text-red-500">
                  {formatCurrency(myBalance.netBalance, group.currency)}
                </span>
              </>
            ) : (
              <span className="text-sm text-gray-400">All settled</span>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
        {(["expenses", "balances"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={[
              "flex-1 py-2 text-sm font-medium rounded-lg capitalize transition-all",
              activeTab === tab
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700",
            ].join(" ")}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Add expense button */}
      {activeTab === "expenses" && (
        <Button onClick={() => setAddExpenseOpen(true)} size="sm">
          <Plus size={15} />
          Add expense
        </Button>
      )}

      {/* Expenses tab */}
      {activeTab === "expenses" && (
        <div className="space-y-2">
          {expensesLoading ? (
            [1, 2, 3].map((i) => <SkeletonCard key={i} />)
          ) : expenses && expenses.length > 0 ? (
            expenses.map((expense, i) => (
              <motion.div
                key={expense.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <ExpenseItem
                  expense={expense}
                  groupId={groupId}
                  currency={group.currency}
                  onEdit={(e) => {
                    setEditingExpense(e);
                    setAddExpenseOpen(true);
                  }}
                />
              </motion.div>
            ))
          ) : (
            <div className="text-center py-14 text-gray-400">
              <Users size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">No expenses yet</p>
            </div>
          )}
        </div>
      )}

      {/* Balances tab */}
      {activeTab === "balances" && balances && (
        <div className="space-y-3">
          {/* Simplify toggle */}
          <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-gray-800">
                Simplify payments
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {simplifyDebts
                  ? "Minimises number of transactions"
                  : "Shows exact debt between each pair"}
              </p>
            </div>
            <button
              role="switch"
              aria-checked={simplifyDebts}
              onClick={() => setSimplifyDebts((v) => !v)}
              className={[
                "relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none",
                simplifyDebts ? "bg-emerald-500" : "bg-gray-200",
              ].join(" ")}
            >
              <span
                className={[
                  "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200",
                  simplifyDebts ? "translate-x-5" : "translate-x-0",
                ].join(" ")}
              />
            </button>
          </div>

          {balances.debts?.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
              <div className="text-4xl mb-2">🎉</div>
              <p className="text-sm font-medium text-gray-600">
                All settled up!
              </p>
              <p className="text-xs text-gray-400 mt-1">
                No outstanding debts in this group
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-700">
                  {simplifyDebts ? "Suggested payments" : "Individual balances"}
                </h3>
                {(balances.debts ?? []).some((d) => d.from === userId) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setSettleOpen(true)}
                  >
                    <HandCoins size={14} />
                    Settle up
                  </Button>
                )}
              </div>
              {(balances.debts ?? []).map((debt, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={[
                    "flex items-center gap-3 bg-white rounded-xl border px-4 py-3",
                    debt.from === userId
                      ? "border-red-100 bg-red-50/30"
                      : "border-gray-100",
                  ].join(" ")}
                >
                  <Avatar
                    name={debt.fromName}
                    avatarUrl={debt.fromAvatarUrl}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700">
                      <span className="font-semibold">
                        {debt.from === userId ? "You" : debt.fromName}
                      </span>
                      {" owe"}
                      {debt.from !== userId && "s"}{" "}
                      <span className="font-semibold">
                        {debt.to === userId ? "you" : debt.toName}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        debt.from === userId
                          ? "text-red-500"
                          : "text-emerald-600"
                      }`}
                    >
                      {formatCurrency(debt.amount, group.currency)}
                    </span>
                    {debt.from === userId && (
                      <button
                        onClick={() => setSettleOpen(true)}
                        className="text-xs px-2 py-1 rounded-lg bg-emerald-500 text-white font-medium hover:bg-emerald-600 transition-colors"
                      >
                        Pay
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Add / Edit Expense Modal */}
      <Modal
        open={addExpenseOpen}
        onClose={() => {
          setAddExpenseOpen(false);
          setEditingExpense(undefined);
        }}
        title={editingExpense ? "Edit expense" : "Add expense"}
        size="md"
      >
        <AddExpenseForm
          group={group}
          editingExpense={editingExpense}
          onClose={() => {
            setAddExpenseOpen(false);
            setEditingExpense(undefined);
          }}
        />
      </Modal>

      {/* Settle Up Modal */}
      {balances && userId && (
        <SettleModal
          open={settleOpen}
          onClose={() => setSettleOpen(false)}
          groupId={groupId}
          currency={group.currency}
          debts={balances.debts}
          currentUserId={userId}
        />
      )}
    </div>
  );
}
