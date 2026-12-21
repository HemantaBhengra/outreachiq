import { randomUUID } from "node:crypto";
import { decode } from "jsonwebtoken";
import request from "supertest";
import { afterAll, describe, expect, it, vi } from "vitest";
import { app } from "../app";
import { prisma } from "../lib/prisma";
import { redis } from "../lib/redis";

describe("Authentication routes — Integration", () => {
  const email = `auth-${randomUUID()}@outreachiq.test`;
  const password = "Long-test-password-123";
  let token = "";
  let userId = "";

  afterAll(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
  });

  it("registers with a normalized email and returns a short-lived token", async () => {
    const response = await request(app).post("/auth/signup").send({
      email: `  ${email.toUpperCase()}  `,
      password,
    });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe(email);
    expect(response.body.user).not.toHaveProperty("hashedPassword");
    expect(typeof response.body.token).toBe("string");

    token = response.body.token;
    userId = response.body.user.id;
    const payload = decode(token);
    expect(payload).toMatchObject({ userId });
    expect((payload as { exp: number; iat: number }).exp - (payload as { exp: number; iat: number }).iat).toBe(900);
  });

  it("rejects a duplicate registration regardless of email case", async () => {
    const response = await request(app).post("/auth/signup").send({
      email: email.toUpperCase(),
      password,
    });

    expect(response.status).toBe(409);
  });

  it("rejects weak registration passwords", async () => {
    const response = await request(app).post("/auth/signup").send({
      email: `weak-${randomUUID()}@outreachiq.test`,
      password: "short",
    });

    expect(response.status).toBe(400);
  });

  it("does not echo submitted credentials in validation errors", async () => {
    const secretPassword = "super-secret-invalid-password";
    const response = await request(app).post("/auth/signup").send({
      email: "invalid-email",
      password: secretPassword,
    });
    expect(response.status).toBe(400);
    expect(JSON.stringify(response.body)).not.toContain(secretPassword);
  });

  it("logs in case-insensitively and rejects incorrect credentials", async () => {
    const success = await request(app).post("/auth/login").send({
      email: email.toUpperCase(),
      password,
    });
    expect(success.status).toBe(200);
    expect(success.body.user.email).toBe(email);
    expect(success.body.user).not.toHaveProperty("hashedPassword");

    const failure = await request(app).post("/auth/login").send({
      email,
      password: "wrong-password-123",
    });
    expect(failure.status).toBe(401);
    expect(failure.body.message).toBe("Invalid email or password");
  });

  it("returns the authenticated user profile without password data", async () => {
    const response = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: userId, email });
    expect(response.body.user).not.toHaveProperty("hashedPassword");
  });

  it("revokes the access token on logout", async () => {
    const redisOpen = vi.spyOn(redis, "isOpen", "get").mockReturnValue(true);
    const redisGet = vi
      .spyOn(redis, "get")
      .mockResolvedValueOnce(null as never)
      .mockResolvedValueOnce("revoked" as never);
    const redisSetEx = vi.spyOn(redis, "setEx").mockResolvedValue("OK" as never);

    try {
      const logout = await request(app)
        .post("/auth/logout")
        .set("Authorization", `Bearer ${token}`);
      expect(logout.status).toBe(204);
      expect(redisSetEx).toHaveBeenCalledWith(
        expect.stringMatching(/^auth:revoked:/),
        expect.any(Number),
        "revoked"
      );

      const profile = await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${token}`);
      expect(profile.status).toBe(401);
    } finally {
      redisOpen.mockRestore();
      redisGet.mockRestore();
      redisSetEx.mockRestore();
    }
  });

  it("fails closed when Redis cannot check token revocation", async () => {
    const redisOpen = vi.spyOn(redis, "isOpen", "get").mockReturnValue(false);
    try {
      const response = await request(app)
        .get("/auth/me")
        .set("Authorization", `Bearer ${token}`);
      expect(response.status).toBe(503);
    } finally {
      redisOpen.mockRestore();
    }
  });

  it("applies a stricter rate limit to login and registration", async () => {
    const redisOpen = vi.spyOn(redis, "isOpen", "get").mockReturnValue(true);
    const increments = vi
      .spyOn(redis, "incr")
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(11);
    try {
      const response = await request(app).post("/auth/login").send({
        email,
        password,
      });
      expect(response.status).toBe(429);
    } finally {
      increments.mockRestore();
      redisOpen.mockRestore();
    }
  });
});
