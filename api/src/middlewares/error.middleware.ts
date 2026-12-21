import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";
import { log } from "../observability/logger";

function isPrismaError(err: unknown): err is { code: string } {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string"
  );
}

function getHttpErrorStatus(err: unknown): number | null {
  if (typeof err !== "object" || err === null || !("status" in err)) return null;
  const status = (err as { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  const httpStatus = getHttpErrorStatus(err);
  if (httpStatus === 400) {
    return res.status(400).json({ message: "Malformed request body" });
  }
  if (httpStatus === 413) {
    return res.status(413).json({ message: "Request body is too large" });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      message: err.message,
    });
  }

  if (isPrismaError(err)) {
    if (err.code === "P2002") {
      return res.status(409).json({
        message: "A record with this unique value already exists",
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        message: "Requested record not found",
      });
    }
  }

  log("error", "unhandled_api_error", {
    requestId: res.getHeader("x-request-id")?.toString(),
    method: req.method,
    route: req.route ? `${req.baseUrl}${String(req.route.path)}` : "unmatched",
    errorType: err.name || "UnknownError",
  });

  return res.status(500).json({
    message: "Internal server error",
  });
};
