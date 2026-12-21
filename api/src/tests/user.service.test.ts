import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../repositories/users.repository", () => ({
  userRepository: { findByEmail: vi.fn(), create: vi.fn(), findById: vi.fn() },
}));
vi.mock("../lib/redis", () => ({ redis: { isOpen: true, setEx: vi.fn() } }));
vi.mock("../utils/password", () => ({ hashPassword: vi.fn(), verifyPassword: vi.fn() }));
vi.mock("../utils/jwt", () => ({ generateToken: vi.fn(() => "signed-test-token") }));

import { redis } from "../lib/redis";
import { userRepository } from "../repositories/users.repository";
import { hashPassword, verifyPassword } from "../utils/password";
import { UserService } from "../services/user.service";
import { ConflictError, UnauthorizedError } from "../utils/errors";

const user = {
  id: "user-1",
  email: "person@example.com",
  hashedPassword: "stored-hash",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
};

describe("UserService", () => {
  const service = new UserService();

  beforeEach(() => vi.clearAllMocks());

  it("normalizes signup email and returns a safe user object", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(hashPassword).mockResolvedValue("new-hash");
    vi.mocked(userRepository.create).mockResolvedValue(user);

    const result = await service.signup(" Person@Example.com ", "Strong-password-123");

    expect(userRepository.findByEmail).toHaveBeenCalledWith("person@example.com");
    expect(userRepository.create).toHaveBeenCalledWith({ email: "person@example.com", password: "new-hash" });
    expect(result).toMatchObject({ token: "signed-test-token", user: { id: "user-1", email: "person@example.com" } });
    expect(result.user).not.toHaveProperty("hashedPassword");
  });

  it("rejects existing accounts and concurrent unique-key conflicts", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    await expect(service.signup(user.email, "Strong-password-123")).rejects.toThrow(ConflictError);

    vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(null);
    vi.mocked(hashPassword).mockResolvedValue("new-hash");
    vi.mocked(userRepository.create).mockRejectedValueOnce(Object.assign(new Error("duplicate"), { code: "P2002" }));
    await expect(service.signup(user.email, "Strong-password-123")).rejects.toThrow(ConflictError);
  });

  it("checks password on login and revokes logout tokens until expiry", async () => {
    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    vi.mocked(verifyPassword).mockResolvedValue(true);
    await expect(service.login(" PERSON@example.com ", "correct-password"))
      .resolves.toMatchObject({ token: "signed-test-token", user: { email: user.email } });
    expect(verifyPassword).toHaveBeenCalledWith("correct-password", "stored-hash");

    vi.mocked(verifyPassword).mockResolvedValue(false);
    await expect(service.login(user.email, "wrong-password")).rejects.toThrow(UnauthorizedError);

    const expiresAt = Math.floor(Date.now() / 1000) + 120;
    await service.logout("token-id", expiresAt);
    expect(redis.setEx).toHaveBeenCalledWith("auth:revoked:token-id", expect.any(Number), "revoked");
  });
});
