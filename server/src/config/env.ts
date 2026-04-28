import { z } from "zod";

// Treat empty strings as undefined for optional fields
const optionalStr = z.string().min(1).optional().or(z.literal("").transform(() => undefined));
const optionalUrl = z.string().url().optional().or(z.literal("").transform(() => undefined));

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  PORT: z.coerce.number().default(8000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("15m"),
  REFRESH_TOKEN_SECRET: z.string().min(32, "REFRESH_TOKEN_SECRET must be at least 32 characters"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default("7d"),
  CLIENT_URL: z.string().url().default("http://localhost:3000"),
  // Telegram — optional; bot is disabled if not set
  TELEGRAM_BOT_TOKEN: optionalStr,
  TELEGRAM_BOT_USERNAME: optionalStr,
  TELEGRAM_WEBHOOK_SECRET: optionalStr,
  TELEGRAM_WEBHOOK_URL: optionalUrl,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
