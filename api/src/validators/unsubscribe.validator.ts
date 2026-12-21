import { z } from "zod";

export const unsubscribeSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/, "Invalid unsubscribe token"),
});
