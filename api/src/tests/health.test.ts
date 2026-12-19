import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app";

describe("System Health & Error Architecture", () => {
  it("GET /health returns 200 ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body).toHaveProperty("timestamp");
  });

  it("GET /campaigns without token returns 401", async () => {
    const res = await request(app).get("/campaigns");
    expect(res.status).toBe(401);
    expect(res.body).toHaveProperty("message", "No token provided");
  });
});
