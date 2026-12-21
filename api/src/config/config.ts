import { config as dotenvConfig} from "dotenv";
import { z } from "zod";

dotenvConfig();

function isValidCorsOrigins(value: string | undefined): boolean {
  if (!value) return true;
  return value.split(",").every((entry) => {
    const origin = entry.trim();
    if (!origin || origin === "*") return false;
    try {
      const url = new URL(origin);
      const secure = url.protocol === "https:" || url.hostname === "localhost";
      return secure && url.origin === origin;
    } catch {
      return false;
    }
  });
}

const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  NODE_ENV: z.enum(["development", "production", "test"]),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must contain at least 32 characters"),
  CORS_ORIGINS: z
    .string()
    .optional()
    .refine(isValidCorsOrigins, "CORS_ORIGINS must be a comma-separated list of exact HTTP(S) origins"),
});

const parsedConfig = configSchema.safeParse(process.env);
if (!parsedConfig.success) {
  const details = parsedConfig.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid API environment configuration (${details})`);
}

const config = parsedConfig.data;

export default config
