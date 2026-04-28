"use client";

import { motion } from "framer-motion";
import {
  ArrowRightLeft,
  Receipt,
  TrendingDown,
  TrendingUp,
  Minus,
} from "lucide-react";
import Link from "next/link";
import { useActivity } from "@/hooks/useExpenses";
import { useAuthStore } from "@/stores/authStore";
import Avatar from "@/components/ui/Avatar";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { formatCurrency, formatRelativeTime } from "@/utils/format";
import type { ActivityItem } from "@/types/api";

function ActivityCard({ item, userId }: { item: ActivityItem; userId: string }) {
  const isSettlement = item.isSettlement;

  let amountLabel = "";
  let amountColor = "text-gray-400";

  if (isSettlement) {
    if (item.iPaid) {
      amountLabel = `-${formatCurrency(item.amount, item.currency)}`;
      amountColor = "text-red-500";
    } else if (item.myShare !== null) {
      amountLabel = `+${formatCurrency(item.amount, item.currency)}`;
      amountColor = "text-emerald-600";
    } else {
      amountLabel = formatCurrency(item.amount, item.currency);
    }
  } else if (item.iPaid) {
    const othersShare = (item.myShare !== null)
      ? item.amount - item.myShare
      : item.amount;
    amountLabel = `+${formatCurrency(othersShare, item.currency)}`;
    amountColor = "text-emerald-600";
  } else if (item.myShare !== null) {
    amountLabel = `-${formatCurrency(item.myShare, item.currency)}`;
    amountColor = "text-red-500";
  } else {
    amountLabel = formatCurrency(item.amount, item.currency);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={[
        "flex items-center gap-3 bg-white rounded-xl border px-4 py-3",
        isSettlement ? "border-emerald-100" : "border-gray-100",
      ].join(" ")}
    >
      {/* Avatar with type badge */}
      <div className="relative flex-shrink-0">
        <Avatar name={item.paidBy.name} avatarUrl={item.paidBy.avatarUrl} size="sm" />
        <div
          className={[
            "absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-white flex items-center justify-center",
            isSettlement ? "bg-emerald-500" : "bg-gray-400",
          ].join(" ")}
        >
          {isSettlement ? (
            <ArrowRightLeft size={8} className="text-white" />
          ) : (
            <Receipt size={8} className="text-white" />
          )}
        </div>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{item.label}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          <Link
            href={`/groups/${item.group.id}`}
            className="text-xs text-emerald-600 hover:underline truncate"
          >
            {item.group.name}
          </Link>
          <span className="text-gray-300 text-xs">·</span>
          <span className="text-xs text-gray-400">{formatRelativeTime(item.createdAt)}</span>
        </div>
      </div>

      {/* Amount */}
      <div className="flex items-center gap-1 flex-shrink-0">
        {item.iPaid && !isSettlement && <TrendingUp size={13} className="text-emerald-500" />}
        {!item.iPaid && item.myShare !== null && !isSettlement && (
          <TrendingDown size={13} className="text-red-400" />
        )}
        {isSettlement && item.iPaid && <TrendingDown size={13} className="text-red-400" />}
        {isSettlement && !item.iPaid && item.myShare !== null && (
          <TrendingUp size={13} className="text-emerald-500" />
        )}
        {!item.iPaid && item.myShare === null && !isSettlement && (
          <Minus size={13} className="text-gray-400" />
        )}
        <span className={`text-sm font-semibold ${amountColor}`}>{amountLabel}</span>
      </div>
    </motion.div>
  );
}

function groupByDate(items: ActivityItem[]) {
  const groups: Record<string, ActivityItem[]> = {};
  for (const item of items) {
    const date = new Date(item.createdAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    let label: string;
    if (date.toDateString() === today.toDateString()) {
      label = "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      label = "Yesterday";
    } else {
      label = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    }

    if (!groups[label]) groups[label] = [];
    groups[label]!.push(item);
  }
  return groups;
}

export default function ActivityPage() {
  const { data: activity, isLoading } = useActivity();
  const userId = useAuthStore((s) => s.user?.id ?? "");

  const grouped = activity ? groupByDate(activity) : {};

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Activity</h1>
        <p className="text-sm text-gray-500 mt-0.5">All expense and payment activity across your groups</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : activity && activity.length > 0 ? (
        <div className="space-y-6">
          {Object.entries(grouped).map(([dateLabel, items]) => (
            <div key={dateLabel}>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                {dateLabel}
              </p>
              <div className="space-y-2">
                {items.map((item, i) => (
                  <ActivityCard key={item.id + i} item={item} userId={userId} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-200"
        >
          <Receipt size={36} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No activity yet</p>
          <p className="text-sm text-gray-400 mt-1">
            Add expenses in a group to see them here
          </p>
        </motion.div>
      )}
    </div>
  );
}
