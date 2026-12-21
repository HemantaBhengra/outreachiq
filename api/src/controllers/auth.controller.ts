import { Request, Response } from "express";
import { userService } from "../services/user.service";
import { asyncHandler } from "../utils/asyncHandler";

class AuthController {
  signup = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await userService.signup(email, password);
    res.status(201).json(result);
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await userService.login(email, password);
    res.status(200).json(result);
  });

  me = asyncHandler(async (req: Request, res: Response) => {
    const user = await userService.getProfile(req.userId as string);
    res.status(200).json({ user });
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    await userService.logout(
      req.authTokenId as string,
      req.authTokenExpiresAt as number
    );
    res.status(204).send();
  });
}

export const authController = new AuthController();
