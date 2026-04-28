"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Users, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useGroups, useCreateGroup } from "@/hooks/useGroups";
import { useAuthStore } from "@/stores/authStore";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import GroupForm from "@/components/groups/GroupForm";
import Avatar from "@/components/ui/Avatar";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { formatCurrency } from "@/utils/format";

export default function GroupsPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const { data: groups, isLoading } = useGroups();
  const createGroup = useCreateGroup();
  const userId = useAuthStore((s) => s.user?.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Groups</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage your expense groups</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} size="sm">
          <Plus size={16} />
          New group
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      ) : groups && groups.length > 0 ? (
        <div className="grid gap-3">
          {groups.map((group, i) => {
            const myRole = group.members.find((m) => m.user.id === userId)?.role;
            return (
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <Link
                  href={`/groups/${group.id}`}
                  className="flex items-center gap-4 bg-white rounded-2xl border border-gray-100 px-5 py-4 hover:border-emerald-200 hover:shadow-sm transition-all group"
                >
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0">
                    <Users size={20} className="text-emerald-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900">{group.name}</p>
                      {myRole === "ADMIN" && (
                        <span className="text-xs px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-600 font-medium">
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <div className="flex -space-x-1.5">
                        {group.members.slice(0, 4).map((m) => (
                          <Avatar key={m.id} name={m.user.name} size="xs" />
                        ))}
                      </div>
                      <span className="text-xs text-gray-500">
                        {group.members.length} member{group.members.length !== 1 ? "s" : ""}
                      </span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-500">{group.currency}</span>
                    </div>
                  </div>
                  <ArrowRight
                    size={16}
                    className="text-gray-300 group-hover:text-emerald-400 transition-colors flex-shrink-0"
                  />
                </Link>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-200"
        >
          <Users size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No groups yet</p>
          <p className="text-sm text-gray-400 mt-1">Create a group to start splitting expenses</p>
          <Button onClick={() => setCreateOpen(true)} size="sm" className="mt-4">
            <Plus size={14} />
            Create first group
          </Button>
        </motion.div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a new group"
        description="Add a name, description, and currency for your group"
      >
        <GroupForm
          onSubmit={(data) => {
            createGroup.mutate(data, {
              onSuccess: () => setCreateOpen(false),
            });
          }}
          isLoading={createGroup.isPending}
        />
      </Modal>
    </div>
  );
}
