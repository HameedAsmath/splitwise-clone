"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Users, ArrowRight } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { formatCurrency } from "@/utils/format";
import type { ApiResponse, OverallBalances } from "@/types/api";
import { SkeletonCard } from "@/components/ui/Skeleton";
import Avatar from "@/components/ui/Avatar";

function useOverallBalances() {
  return useQuery({
    queryKey: ["balances", "overall"],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<OverallBalances>>(
        "/api/users/me/balances",
      );
      return data.data;
    },
  });
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading } = useOverallBalances();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Hello, {user?.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">
          Here&apos;s your balance overview
        </p>
      </div>

      {/* Balance cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {isLoading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <TrendingDown size={20} className="text-red-500" />
                </div>
                <span className="text-sm font-medium text-gray-500">
                  You owe
                </span>
              </div>
              <p className="text-3xl font-bold text-red-500">
                {formatCurrency(data?.totalOwed ?? 0)}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <TrendingUp size={20} className="text-emerald-500" />
                </div>
                <span className="text-sm font-medium text-gray-500">
                  Owed to you
                </span>
              </div>
              <p className="text-3xl font-bold text-emerald-500">
                {formatCurrency(data?.totalOwedToYou ?? 0)}
              </p>
            </motion.div>
          </>
        )}
      </div>

      {/* Group balances */}
      {data && data.groups?.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-3">
            By group
          </h2>
          <div className="space-y-2">
            {data.groups.map(({ group, netBalance, debts }) => (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <Link
                  href={`/groups/${group.id}`}
                  className="flex items-center gap-4 bg-white rounded-xl border border-gray-100 px-4 py-3 hover:border-emerald-200 hover:shadow-sm transition-all group"
                >
                  <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center">
                    <Users size={16} className="text-gray-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {group.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {debts.length === 0
                        ? "All settled"
                        : `${debts.length} pending transaction${debts.length > 1 ? "s" : ""}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        netBalance > 0
                          ? "text-emerald-600"
                          : netBalance < 0
                            ? "text-red-500"
                            : "text-gray-400"
                      }`}
                    >
                      {netBalance > 0 ? "+" : ""}
                      {formatCurrency(netBalance, group.currency)}
                    </span>
                    <ArrowRight
                      size={16}
                      className="text-gray-300 group-hover:text-emerald-400 transition-colors"
                    />
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {data && data.groups?.length === 0 && !isLoading && (
        <div className="text-center py-16 text-gray-400">
          <Users size={40} className="mx-auto mb-3 opacity-40" />
          <p className="text-sm">No groups yet.</p>
          <Link
            href="/groups"
            className="text-sm text-emerald-600 font-medium hover:underline mt-1 inline-block"
          >
            Create your first group →
          </Link>
        </div>
      )}
    </div>
  );
}
