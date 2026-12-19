import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";

function isPrismaError(err: unknown): err is { code: string } {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string"
  );
}

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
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

  console.error("Unhandled API error:", err);

  return res.status(500).json({
    message: "Internal server error",
  });
};
