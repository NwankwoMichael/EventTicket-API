import "dotenv/config";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(5010),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    REDIS_URL: z.string().min(1, "REDIS_URL is required"),
    LOGLEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace"])
      .default("info"),
    JWT_ACCESS_SECRET: z
      .string()
      .min(16, "JWT_ACCESS_SECRET must be at least 16 characters"),
    JWT_EXPIRES_IN: z.string().min(1).default("1d"),
    CORS_ORIGIN: z.string().default("*"),
    RESERVATION_EXPIRY_MINUTES: z.coerce.number().int().positive().default(5),
    OPENAPI_VERSION: z.string().default("1.0.0"),
  })
  .transform((data) => ({
    ...data,
    isProduction: data.NODE_ENV === "production",
    isDevelopment: data.NODE_ENV === "development",
    isTest: data.NODE_ENV === "test",
  }));

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "❌ Invalid environment variables:\n",
    JSON.stringify(z.treeifyError(parsed.error), null, 2),
  );

  process.exit(1);
}

export const env = parsed.data;
