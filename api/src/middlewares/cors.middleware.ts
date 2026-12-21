import { NextFunction, Request, Response } from "express";

const defaults = process.env.NODE_ENV === "production" ? "" : "http://localhost:5173";
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS ?? defaults)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);

export function corsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const origin = req.headers.origin;
  res.vary("Origin");

  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ message: "Origin is not allowed" });
  }

  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
  }

  if (req.method === "OPTIONS") return res.status(204).end();
  return next();
}
