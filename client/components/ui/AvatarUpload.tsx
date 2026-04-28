"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Loader2 } from "lucide-react";
import { getInitials } from "@/utils/format";
import { useAvatarUpload } from "@/hooks/useAuth";

type AvatarUploadProps = {
  name: string;
  avatarUrl?: string | null;
  size?: "md" | "lg" | "xl";
  editable?: boolean;
};

const sizeMap = {
  md: { outer: "w-16 h-16", text: "text-lg", icon: 14 },
  lg: { outer: "w-20 h-20", text: "text-xl", icon: 16 },
  xl: { outer: "w-24 h-24", text: "text-2xl", icon: 18 },
};

const colors = [
  "from-emerald-400 to-teal-500",
  "from-blue-400 to-indigo-500",
  "from-violet-400 to-purple-500",
  "from-orange-400 to-red-500",
  "from-pink-400 to-rose-500",
  "from-cyan-400 to-sky-500",
];

function getGradient(name: string): string {
  const idx = name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % colors.length;
  return colors[idx] ?? colors[0]!;
}

export default function AvatarUpload({
  name,
  avatarUrl,
  size = "lg",
  editable = false,
}: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const upload = useAvatarUpload();
  const s = sizeMap[size];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show preview immediately
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    upload.mutate(file, {
      onError: () => setPreview(null),
    });
  };

  const displayUrl = preview ?? avatarUrl;

  return (
    <div className="relative inline-block">
      <div
        className={[
          `${s.outer} rounded-full overflow-hidden ring-4 ring-white shadow-lg`,
          editable ? "cursor-pointer" : "",
        ].join(" ")}
        onClick={() => editable && inputRef.current?.click()}
      >
        {displayUrl ? (
          <img
            src={displayUrl.startsWith("/uploads/")
              ? `${process.env.NEXT_PUBLIC_API_URL}${displayUrl}`
              : displayUrl}
            alt={name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${getGradient(name)} flex items-center justify-center`}
          >
            <span className={`${s.text} font-bold text-white`}>{getInitials(name)}</span>
          </div>
        )}

        {/* Loading overlay */}
        <AnimatePresence>
          {upload.isPending && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-full"
            >
              <Loader2 size={s.icon} className="text-white animate-spin" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Camera overlay button */}
      {editable && (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => inputRef.current?.click()}
          className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-emerald-500 hover:bg-emerald-600 border-2 border-white flex items-center justify-center shadow-sm transition-colors"
        >
          <Camera size={12} className="text-white" />
        </motion.button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}
