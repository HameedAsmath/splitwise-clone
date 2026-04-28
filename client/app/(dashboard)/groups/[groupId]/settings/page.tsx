"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, UserMinus, Crown, UserPlus } from "lucide-react";
import Link from "next/link";
import {
  useGroup,
  useUpdateGroup,
  useDeleteGroup,
  useRemoveMember,
} from "@/hooks/useGroups";
import { useAuthStore } from "@/stores/authStore";
import Button from "@/components/ui/Button";
import AvatarUpload from "@/components/ui/AvatarUpload";
import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import UserSearchInput from "@/components/shared/UserSearchInput";
import GroupForm from "@/components/groups/GroupForm";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";

type Props = { params: Promise<{ groupId: string }> };

export default function GroupSettingsPage({ params }: Props) {
  const { groupId } = use(params);
  const router = useRouter();
  const { data: group } = useGroup(groupId);
  const userId = useAuthStore((s) => s.user?.id);
  const storeUser = useAuthStore((s) => s.user);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState<string | null>(null);
  const [showAddMember, setShowAddMember] = useState(false);

  const updateGroup = useUpdateGroup(groupId);
  const deleteGroup = useDeleteGroup(groupId);
  const removeMember = useRemoveMember(groupId);

  if (!group) return null;

  const myRole = group.members.find((m) => m.user.id === userId)?.role;
  const isAdmin = myRole === "ADMIN";
  const existingMemberIds = group.members.map((m) => m.user.id);

  return (
    <div className="space-y-6 max-w-lg">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/groups/${groupId}`}
          className="p-2 rounded-xl hover:bg-gray-100 text-gray-500"
        >
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-xl font-bold text-gray-900">Group Settings</h1>
      </div>

      {/* Members */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">
            Members ({group.members.length})
          </h2>
          {isAdmin && (
            <button
              onClick={() => setShowAddMember((v) => !v)}
              className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium hover:text-emerald-700 transition-colors"
            >
              <UserPlus size={13} />
              Add member
            </button>
          )}
        </div>

        {/* Add member search dropdown */}
        <AnimatePresence>
          {isAdmin && showAddMember && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <UserSearchInput
                groupId={groupId}
                existingMemberIds={existingMemberIds}
                onAdded={() => setShowAddMember(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Member list */}
        <div className="space-y-1">
          {group.members.map((m) => {
            const isCurrentUser = m.user.id === userId;
            const isSelf = isCurrentUser;

            return (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 py-2 px-1 rounded-xl hover:bg-gray-50 transition-colors group"
              >
                {/* Avatar — editable only for self */}
                {isSelf ? (
                  <AvatarUpload
                    name={storeUser?.name ?? m.user.name}
                    avatarUrl={storeUser?.avatarUrl ?? m.user.avatarUrl}
                    size="md"
                    editable
                  />
                ) : (
                  <Avatar name={m.user.name} avatarUrl={m.user.avatarUrl} size="md" />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-gray-900">
                      {isCurrentUser ? "You" : m.user.name}
                    </p>
                    {m.role === "ADMIN" && (
                      <Badge variant="yellow">
                        <Crown size={10} className="mr-0.5" />
                        Admin
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 truncate">{m.user.email}</p>
                </div>

                {isAdmin && !isCurrentUser && (
                  <button
                    onClick={() => setRemovingMember(m.user.id)}
                    className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
                    title="Remove member"
                  >
                    <UserMinus size={15} />
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Group details */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">Group details</h2>
            <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          </div>
          <p className="text-sm font-medium text-gray-900">{group.name}</p>
          {group.description && (
            <p className="text-sm text-gray-500 mt-0.5">{group.description}</p>
          )}
          <p className="text-xs text-gray-400 mt-1">Currency: {group.currency}</p>
        </div>
      )}

      {/* Danger zone */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-red-100 p-5">
          <h2 className="text-sm font-semibold text-red-600 mb-3">Danger Zone</h2>
          <p className="text-xs text-gray-500 mb-3">
            Deleting this group will permanently remove all expenses and data. You must settle all
            balances first.
          </p>
          <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
            Delete group
          </Button>
        </div>
      )}

      {/* Dialogs */}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() =>
          deleteGroup.mutate(undefined, { onSuccess: () => router.push("/groups") })
        }
        loading={deleteGroup.isPending}
        title="Delete this group?"
        description="This will permanently delete the group and all its expenses. Make sure all balances are settled first."
        confirmLabel="Delete group"
      />

      <ConfirmDialog
        open={!!removingMember}
        onClose={() => setRemovingMember(null)}
        onConfirm={() =>
          removingMember &&
          removeMember.mutate(removingMember, { onSuccess: () => setRemovingMember(null) })
        }
        loading={removeMember.isPending}
        title="Remove member?"
        description="This member will lose access to the group and all its expenses."
        confirmLabel="Remove"
      />

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit group" size="sm">
        <GroupForm
          initialData={{ ...group, description: group.description ?? undefined }}
          submitLabel="Save changes"
          isLoading={updateGroup.isPending}
          onSubmit={(data) => updateGroup.mutate(data, { onSuccess: () => setEditOpen(false) })}
        />
      </Modal>
    </div>
  );
}
