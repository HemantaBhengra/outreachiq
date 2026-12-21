import { describe, it, expect, beforeEach, beforeAll } from "vitest";
import request from "supertest";
import { app } from "../app";
import { prisma } from "../lib/prisma";
import { getIntegrationAuthHeader } from "./helpers/auth";

describe("Campaign Routes — Integration", () => {
  let authorization: string;

  beforeAll(async () => {
    authorization = await getIntegrationAuthHeader();
  });

  beforeEach(async () => {
    await prisma.campaign.deleteMany();
  });

  it("should create a campaign with valid data", async () => {
    const res = await request(app)
      .post("/campaigns")
      .set("Authorization", authorization)
      .send({
        name: "Q4 Outreach",
        subject: "Quick question",
        body: "Hi there...",
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("createdAt");
    expect(res.body.name).toBe("Q4 Outreach");
  });

  it("should return 400 for invalid data", async () => {
    const res = await request(app)
      .post("/campaigns")
      .set("Authorization", authorization)
      .send({ name: "", subject: "Quick question" });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("message", "Validation failed");
  });

  it("should get all campaigns", async () => {
    const res = await request(app)
      .get("/campaigns")
      .set("Authorization", authorization);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.campaigns)).toBe(true);
  });

  it("should get a campaign by id", async () => {
    const createRes = await request(app)
      .post("/campaigns")
      .set("Authorization", authorization)
      .send({
        name: "Q4 Outreach",
        subject: "Quick question",
        body: "Hi there...",
      });

    const campaignId = createRes.body.id;
    const res = await request(app)
      .get(`/campaigns/${campaignId}`)
      .set("Authorization", authorization);

    expect(res.status).toBe(200);
    expect(res.body.id).toBe(campaignId);
  });

  it("should return 404 for non-existent campaign", async () => {
    const res = await request(app)
      .get("/campaigns/nonexistent")
      .set("Authorization", authorization);

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("message");
  });

  it("prevents a different user from reading an owned campaign", async () => {
    const otherAuthorization = await getIntegrationAuthHeader(
      "campaign-other-owner@outreachiq.test"
    );
    const created = await request(app)
      .post("/campaigns")
      .set("Authorization", authorization)
      .send({ name: "Private", subject: "Private", body: "Private" });

    const response = await request(app)
      .get(`/campaigns/${created.body.id}`)
      .set("Authorization", otherAuthorization);

    expect(response.status).toBe(403);
  });

  it("should update a campaign", async () => {
    const createRes = await request(app)
      .post("/campaigns")
      .set("Authorization", authorization)
      .send({
        name: "Update Test Campaign",
        subject: "Test Subject",
        body: "Test Body",
      });

    const campaignId = createRes.body.id;
    const res = await request(app)
      .put(`/campaigns/${campaignId}`)
      .set("Authorization", authorization)
      .send({ name: "Updated Test Campaign" });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Updated Test Campaign");
  });

  it("should delete a campaign", async () => {
    const createRes = await request(app)
      .post("/campaigns")
      .set("Authorization", authorization)
      .send({
        name: "Delete Test Campaign",
        subject: "Test Subject",
        body: "Test Body",
      });

    const campaignId = createRes.body.id;
    const res = await request(app)
      .delete(`/campaigns/${campaignId}`)
      .set("Authorization", authorization);

    expect(res.status).toBe(204);
  });
});
