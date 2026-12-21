import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .pipe(z.email("Invalid email"))
  .transform((email) => email.toLowerCase());

export const signupSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(72, "Password must be at most 72 characters")
    .refine(
      (password) => Buffer.byteLength(password, "utf8") <= 72,
      "Password must be at most 72 UTF-8 bytes"
    ),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required")
    .max(72, "Password must be at most 72 characters")
    .refine(
      (password) => Buffer.byteLength(password, "utf8") <= 72,
      "Password must be at most 72 UTF-8 bytes"
    ),
});
