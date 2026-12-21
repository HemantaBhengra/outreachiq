import { Request, Response } from "express";
import { unsubscribe } from "../services/unsubscribe.service";
import { asyncHandler } from "../utils/asyncHandler";
import { BadRequestError } from "../utils/errors";
import { unsubscribeSchema } from "../validators/unsubscribe.validator";

export const showUnsubscribeController = asyncHandler(
  async (req: Request, res: Response) => {
    const tokenResult = unsubscribeSchema.shape.token.safeParse(req.query.token);
    if (!tokenResult.success) {
      throw new BadRequestError("Invalid unsubscribe token");
    }
    const token = tokenResult.data;
    res.type("html").send(
      `<!doctype html><html><body><main><h1>Unsubscribe</h1><p>Confirm that you want to stop receiving these emails.</p><form method="post" action="/unsubscribe"><input type="hidden" name="token" value="${token}"><button type="submit">Unsubscribe</button></form></main></body></html>`
    );
  }
);

export const unsubscribeController = asyncHandler(
  async (req: Request, res: Response) => {
    const tokenResult = unsubscribeSchema.shape.token.safeParse(
      (req.body as { token?: unknown } | undefined)?.token ?? req.query.token
    );
    if (!tokenResult.success) {
      throw new BadRequestError("Invalid unsubscribe token");
    }
    await unsubscribe(tokenResult.data);
    res.status(204).send();
  }
);
