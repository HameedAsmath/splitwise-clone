import { getInitials } from "@/utils/format";

type AvatarProps = {
  name: string;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
};

const sizeMap = {
  xs: "w-6 h-6 text-xs",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
};

const gradients = [
  "from-emerald-400 to-teal-500",
  "from-blue-400 to-indigo-500",
  "from-violet-400 to-purple-500",
  "from-orange-400 to-red-500",
  "from-pink-400 to-rose-500",
  "from-cyan-400 to-sky-500",
];

function getGradient(name: string): string {
  const idx = name.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) % gradients.length;
  return gradients[idx] ?? gradients[0]!;
}

function resolveUrl(url: string): string {
  if (url.startsWith("/uploads/")) {
    return `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}${url}`;
  }
  return url;
}

export default function Avatar({ name, avatarUrl, size = "md" }: AvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={resolveUrl(avatarUrl)}
        alt={name}
        className={`${sizeMap[size]} rounded-full object-cover ring-2 ring-white flex-shrink-0`}
        onError={(e) => {
          // Fallback to initials if image fails to load
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }

  return (
    <div
      className={`${sizeMap[size]} bg-gradient-to-br ${getGradient(name)} rounded-full flex items-center justify-center font-semibold text-white ring-2 ring-white flex-shrink-0`}
    >
      {getInitials(name)}
    </div>
  );
}
