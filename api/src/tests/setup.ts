import { vi } from "vitest";
import { redis } from "../lib/redis";

process.env.NODE_ENV ??= "test";
process.env.JWT_SECRET ??= "test-only-secret-with-at-least-32-bytes";
process.env.EMAIL_UNSUBSCRIBE_SECRET ??= "test-unsubscribe-secret-with-at-least-32-bytes";
process.env.RESEND_WEBHOOK_SECRET ??= `whsec_${Buffer.from("test-resend-webhook-secret").toString("base64")}`;
process.env.CORS_ORIGINS ??= "http://localhost:5173";

vi.spyOn(redis, "isOpen", "get").mockReturnValue(true);
vi.spyOn(redis, "get").mockResolvedValue(null as never);
vi.spyOn(redis, "setEx").mockResolvedValue("OK" as never);
vi.spyOn(redis, "incr").mockResolvedValue(1);
vi.spyOn(redis, "expire").mockResolvedValue(1);
vi.spyOn(redis, "del").mockResolvedValue(0);
