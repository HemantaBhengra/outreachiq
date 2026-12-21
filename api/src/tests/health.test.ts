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

  it("sets security headers on API responses", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("DENY");
    expect(res.headers["content-security-policy"]).toContain("default-src 'none'");
  });

  it("allows configured CORS origins and rejects unconfigured origins", async () => {
    const allowed = await request(app)
      .get("/health")
      .set("Origin", "http://localhost:5173");
    expect(allowed.status).toBe(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");

    const blocked = await request(app)
      .get("/health")
      .set("Origin", "https://not-allowed.example");
    expect(blocked.status).toBe(403);
  });

  it("handles CORS preflight requests", async () => {
    const res = await request(app)
      .options("/auth/login")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST");
    expect(res.status).toBe(204);
    expect(res.headers["access-control-allow-methods"]).toContain("POST");
  });

  it("returns 400 for malformed JSON without leaking parser details", async () => {
    const res = await request(app)
      .post("/auth/login")
      .set("Content-Type", "application/json")
      .send("{");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Malformed request body" });
  });
});
