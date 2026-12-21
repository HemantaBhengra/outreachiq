import { randomUUID } from "node:crypto";
import { NextFunction, Request, Response } from "express";
import { recordHttpRequest } from "../observability/metrics";
import { log } from "../observability/logger";

export function requestLoggingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const requestId = randomUUID();
  const startedAt = process.hrtime.bigint();
  res.setHeader("x-request-id", requestId);

  res.once("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    recordHttpRequest(req.method, res.statusCode, durationMs);
    const route = req.route
      ? `${req.baseUrl}${String(req.route.path)}`
      : "unmatched";
    const level = res.statusCode >= 500 ? "error" : durationMs >= 1000 ? "warn" : "info";
    log(level, "http_request", {
      requestId,
      method: req.method,
      route,
      status: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    });
  });

  next();
}
