"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, User, Shield, Send, CheckCircle2, Copy, ExternalLink } from "lucide-react";
import { useCurrentUser, useUpdateProfile, useTelegramStatus, useGenerateTelegramToken } from "@/hooks/useAuth";
import { useAuthStore } from "@/stores/authStore";
import AvatarUpload from "@/components/ui/AvatarUpload";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import type { TelegramLinkToken } from "@/types/api";

export default function ProfilePage() {
  const { data: user } = useCurrentUser();
  const storeUser = useAuthStore((s) => s.user);
  const updateProfile = useUpdateProfile();
  const { data: telegramStatus } = useTelegramStatus();
  const generateToken = useGenerateTelegramToken();

  const displayUser = user ?? storeUser;

  const [name, setName] = useState(displayUser?.name ?? "");
  const [linkToken, setLinkToken] = useState<TelegramLinkToken | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (displayUser?.name) setName(displayUser.name);
  }, [displayUser?.name]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && name !== displayUser?.name) {
      updateProfile.mutate({ name: name.trim() });
    }
  };

  const handleGenerateToken = () => {
    generateToken.mutate(undefined, {
      onSuccess: (data) => {
        setLinkToken(data);
        setCopied(false);
      },
    });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!displayUser) return null;

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your account settings and avatar</p>
      </div>

      {/* Avatar section */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-gray-100 p-6"
      >
        <h2 className="text-sm font-semibold text-gray-700 mb-5">Profile picture</h2>
        <div className="flex items-center gap-5">
          <AvatarUpload
            name={displayUser.name}
            avatarUrl={displayUser.avatarUrl}
            size="xl"
            editable
          />
          <div className="space-y-1">
            <p className="text-sm font-medium text-gray-900">{displayUser.name}</p>
            <p className="text-xs text-gray-400">{displayUser.email}</p>
            <p className="text-xs text-gray-400 mt-2">
              Click the camera icon to upload a new photo.
              <br />
              JPEG, PNG, WebP or GIF · Max 5 MB
            </p>
          </div>
        </div>
      </motion.div>

      {/* Name / email */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-white rounded-2xl border border-gray-100 p-6"
      >
        <h2 className="text-sm font-semibold text-gray-700 mb-5">Account details</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            leftIcon={<User size={15} />}
            placeholder="Your name"
          />
          <Input
            label="Email"
            value={displayUser.email}
            leftIcon={<Mail size={15} />}
            disabled
            hint="Email cannot be changed"
          />
          <Button
            type="submit"
            size="sm"
            loading={updateProfile.isPending}
            disabled={!name.trim() || name === displayUser.name}
          >
            Save changes
          </Button>
        </form>
      </motion.div>

      {/* Telegram Integration */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl border border-gray-100 p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Send size={16} className="text-sky-500" />
          <h2 className="text-sm font-semibold text-gray-700">Telegram</h2>
          {telegramStatus?.linked && (
            <span className="ml-auto flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              <CheckCircle2 size={11} />
              Linked{telegramStatus.telegramUsername ? ` · @${telegramStatus.telegramUsername}` : ""}
            </span>
          )}
        </div>

        {telegramStatus?.linked ? (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">
              Your account is linked to Telegram. You can use expense commands in any linked group.
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleGenerateToken}
              loading={generateToken.isPending}
            >
              Re-link with a different account
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-gray-500">
              Link your Telegram account to add expenses and check balances directly from any Telegram group.
            </p>

            {!linkToken ? (
              <Button
                size="sm"
                onClick={handleGenerateToken}
                loading={generateToken.isPending}
              >
                <Send size={13} />
                Generate link code
              </Button>
            ) : (
              <AnimatePresence>
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  <p className="text-xs text-gray-600 font-medium">
                    Open a DM with your Splitwise bot and send:
                  </p>
                  <div className="flex items-center gap-2 bg-gray-50 rounded-xl border border-gray-200 px-3 py-2">
                    <code className="flex-1 text-sm font-mono text-gray-800 select-all">
                      /start {linkToken.token}
                    </code>
                    <button
                      onClick={() => handleCopy(`/start ${linkToken.token}`)}
                      className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Copy command"
                    >
                      {copied ? (
                        <CheckCircle2 size={14} className="text-emerald-500" />
                      ) : (
                        <Copy size={14} className="text-gray-400" />
                      )}
                    </button>
                  </div>
                  {linkToken.deepLink && (
                    <a
                      href={linkToken.deepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-sky-600 hover:text-sky-700 font-medium"
                    >
                      <ExternalLink size={12} />
                      Open in Telegram
                    </a>
                  )}
                  <p className="text-xs text-gray-400">
                    Code expires in {linkToken.expiresInMinutes} minutes.
                  </p>
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        )}
      </motion.div>

      {/* Security info */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-white rounded-2xl border border-gray-100 p-6"
      >
        <div className="flex items-center gap-2 mb-2">
          <Shield size={16} className="text-emerald-500" />
          <h2 className="text-sm font-semibold text-gray-700">Security</h2>
        </div>
        <p className="text-xs text-gray-400">
          Your account uses secure session-based authentication with automatic token rotation.
          Logging out invalidates your session across all devices.
        </p>
      </motion.div>
    </div>
  );
}
