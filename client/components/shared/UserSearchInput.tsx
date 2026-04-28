"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, UserPlus, Loader2, X } from "lucide-react";
import { useUserSearch } from "@/hooks/useGroups";
import { useAddMember } from "@/hooks/useGroups";
import Avatar from "@/components/ui/Avatar";
import type { User } from "@/types/api";

type UserSearchInputProps = {
  groupId: string;
  /** Already-member user IDs to show as disabled */
  existingMemberIds: string[];
  onAdded?: (user: User) => void;
};

export default function UserSearchInput({
  groupId,
  existingMemberIds,
  onAdded,
}: UserSearchInputProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: results = [], isFetching } = useUserSearch(query, groupId);
  const addMember = useAddMember(groupId);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSelect = (user: User) => {
    addMember.mutate(user.email, {
      onSuccess: () => {
        setQuery("");
        setOpen(false);
        onAdded?.(user);
      },
    });
  };

  const showDropdown = open && query.trim().length >= 2;

  return (
    <div ref={containerRef} className="relative">
      {/* Input */}
      <div className="relative flex items-center">
        <div className="absolute left-3 text-gray-400 pointer-events-none">
          {isFetching ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Search size={15} />
          )}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search by name or email…"
          className="w-full pl-9 pr-8 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent placeholder:text-gray-400"
        />
        {query && (
          <button
            className="absolute right-3 text-gray-400 hover:text-gray-600"
            onClick={() => {
              setQuery("");
              setOpen(false);
              inputRef.current?.focus();
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute z-50 top-full mt-1.5 left-0 right-0 bg-white border border-gray-100 rounded-xl shadow-lg overflow-hidden"
          >
            {results.length === 0 && !isFetching ? (
              <div className="flex flex-col items-center py-6 text-gray-400">
                <Search size={20} className="mb-2 opacity-50" />
                <p className="text-xs">No users found for &ldquo;{query}&rdquo;</p>
                <p className="text-xs mt-0.5 opacity-70">Try a different name or email</p>
              </div>
            ) : (
              <ul className="py-1 max-h-56 overflow-y-auto">
                {results.map((user) => {
                  const isAlready = existingMemberIds.includes(user.id);
                  const isAdding = addMember.isPending && addMember.variables === user.email;

                  return (
                    <motion.li
                      key={user.id}
                      initial={{ opacity: 0, x: -4 }}
                      animate={{ opacity: 1, x: 0 }}
                    >
                      <button
                        type="button"
                        disabled={isAlready || isAdding}
                        onClick={() => !isAlready && handleSelect(user)}
                        className={[
                          "w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors",
                          isAlready
                            ? "opacity-40 cursor-not-allowed"
                            : "hover:bg-emerald-50 cursor-pointer",
                        ].join(" ")}
                      >
                        {/* Avatar */}
                        <div className="flex-shrink-0">
                          <Avatar
                            name={user.name}
                            avatarUrl={user.avatarUrl}
                            size="sm"
                          />
                        </div>

                        {/* User info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {user.name}
                          </p>
                          <p className="text-xs text-gray-400 truncate">{user.email}</p>
                        </div>

                        {/* Action indicator */}
                        <div className="flex-shrink-0">
                          {isAlready ? (
                            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                              Already in group
                            </span>
                          ) : isAdding ? (
                            <Loader2 size={14} className="animate-spin text-emerald-500" />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-emerald-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <UserPlus size={12} className="text-emerald-600" />
                            </div>
                          )}
                        </div>
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-gray-50 px-3 py-2">
              <p className="text-xs text-gray-400">
                Showing users registered in Splitwise · Type at least 2 characters
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
