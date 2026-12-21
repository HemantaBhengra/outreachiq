import { userRepository } from "../repositories/users.repository";
import { redis } from "../lib/redis";
import {
  ConflictError,
  ServiceUnavailableError,
  UnauthorizedError,
} from "../utils/errors";
import { generateToken } from "../utils/jwt";
import { hashPassword, verifyPassword } from "../utils/password";

export class UserService {
  async signup(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await userRepository.findByEmail(normalizedEmail);
    if (existingUser) throw new ConflictError("User already exists");
    const hashedPassword = await hashPassword(password);

    let user;
    try {
      user = await userRepository.create({
        email: normalizedEmail,
        password: hashedPassword,
      });
    } catch (error) {
      // The unique index is the race-safe authority if concurrent signups pass
      // the existence check at the same time.
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictError("User already exists");
      }
      throw error;
    }

    const token = generateToken(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      token,
    };
  }

  async login(email: string, password: string) {
    const user = await userRepository.findByEmail(email.trim().toLowerCase());
    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const isValid = await verifyPassword(password, user.hashedPassword);
    if (!isValid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const token = generateToken(user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      token,
    };
  }

  async getProfile(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw new UnauthorizedError("Invalid or expired token");
    return {
      id: user.id,
      email: user.email,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async logout(tokenId: string, expiresAt: number): Promise<void> {
    const ttlSeconds = Math.ceil(expiresAt - Date.now() / 1000);
    if (ttlSeconds <= 0) return;
    if (!redis.isOpen) {
      throw new ServiceUnavailableError("Session revocation is unavailable");
    }
    await redis.setEx(`auth:revoked:${tokenId}`, ttlSeconds, "revoked");
  }
}

export const userService = new UserService();
