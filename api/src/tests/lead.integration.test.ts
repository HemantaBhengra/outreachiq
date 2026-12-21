import { describe, it, expect, beforeEach, beforeAll } from "vitest"
import request from "supertest"
import { app } from "../app"
import { prisma } from "../lib/prisma"
import { getIntegrationAuthHeader } from "./helpers/auth"
import { createUnsubscribeToken } from "../utils/unsubscribeToken"

describe("Lead Routes — Integration", () => {
    let authorization: string;

    beforeAll(async () => {
        authorization = await getIntegrationAuthHeader();
    });

    beforeEach(async ()=>{
        await prisma.lead.deleteMany()
    })
    
    // Test 1: Valid data → 201
    it("should create a lead with valid data", async () => {
        const res = await request(app)
            .post("/leads")
            .set("Authorization", authorization)
            .send({
                email: "Hemant@example.com",
                name: "Hemant Bhengra",
                company: "Acme Corp"
            })

        expect(res.status).toBe(201)
        expect(res.body).toHaveProperty("id")
        expect(res.body).toHaveProperty("status", "pending")
    })

    // Test 2: Invalid data → 400
    it("should return 400 for invalid data", async () => {
        const res = await request(app)
            .post("/leads")
            .set("Authorization", authorization)
            .send({
                email: "notanemail",
                name: ""
                // missing company
            })
            
        expect(res.status).toBe(400)
        expect(res.body).toHaveProperty("message", "Validation failed")
    })

    // Test 3: GET all leads → 200 with array
    it("should get all leads", async () => {
        const res = await request(app)
            .get("/leads")
            .set("Authorization", authorization)

        expect(res.status).toBe(200)
        expect(Array.isArray(res.body.leads)).toBe(true)
    })

    it("should get a lead by id", async()=>{
        const creatRes = await request(app)
        .post("/leads")
        .set("Authorization", authorization)
        .send({
            email: "test@example.com",
            name: "Test User",
            company: "Test Corp"
        })

        const leadId = creatRes.body.id

        const res = await request(app)
        .get(`/leads/${leadId}`)
        .set("Authorization", authorization)

        expect(res.status).toBe(200);
        expect(res.body.id).toBe(leadId)
        expect(res.body.email).toBe("test@example.com")
    })

    it("should return 404 for non-existent lead", async () => {
        const res = await request(app)
        .get("/leads/nonexistent")
        .set("Authorization", authorization)

        expect(res.status).toBe(404)
        expect(res.body).toHaveProperty("message")
    })

    it("prevents a different user from reading an owned lead", async () => {
        const otherAuthorization = await getIntegrationAuthHeader(
            "lead-other-owner@outreachiq.test"
        );
        const created = await request(app)
            .post("/leads")
            .set("Authorization", authorization)
            .send({ email: `private-${Date.now()}@example.com`, name: "Private", company: "Example" });

        const response = await request(app)
            .get(`/leads/${created.body.id}`)
            .set("Authorization", otherAuthorization);

        expect(response.status).toBe(403);
    })

    it("should update a lead", async () => {
    const createRes = await request(app)
        .post("/leads")
        .set("Authorization", authorization)
        .send({
            email: "update@example.com",
            name: "Update Test",
            company: "Update Corp"
        })
    
    const leadId = createRes.body.id
    
    const res = await request(app)
        .put(`/leads/${leadId}`)
        .set("Authorization", authorization)
        .send({ name: "Updated Name" })
    
    expect(res.status).toBe(200)
    expect(res.body.name).toBe("Updated Name")
})

it("should delete a lead", async () => {
    const createRes = await request(app)
        .post("/leads")
        .set("Authorization", authorization)
        .send({
            email: "delete@example.com",
            name: "Delete Test",
            company: "Delete Corp"
        })
    
    const leadId = createRes.body.id
    
    const res = await request(app)
        .delete(`/leads/${leadId}`)
        .set("Authorization", authorization)
    
    expect(res.status).toBe(204)
})

it("records opt-in consent and one-click unsubscribe suppresses future sends", async () => {
    const email = `consent-${Date.now()}@example.com`;
    const createRes = await request(app)
        .post("/leads")
        .set("Authorization", authorization)
        .send({
            email,
            name: "Consent Test",
            company: "Example Corp",
            consentAt: new Date().toISOString(),
            consentSource: "signup form",
        });

    expect(createRes.status).toBe(201);
    expect(createRes.body.consentAt).toBeTruthy();

    const token = createUnsubscribeToken(createRes.body.id);
    const page = await request(app).get(`/unsubscribe?token=${token}`);
    expect(page.status).toBe(200);
    expect(page.text).toContain("Confirm that you want to stop receiving these emails");

    const unsubscribeRes = await request(app)
        .post(`/unsubscribe?token=${token}`)
        .type("form")
        .send({ "List-Unsubscribe": "One-Click" });
    expect(unsubscribeRes.status).toBe(204);

    const lead = await prisma.lead.findUnique({ where: { id: createRes.body.id } });
    const suppression = await prisma.suppressionList.findUnique({ where: { email } });
    expect(lead?.consentAt).toBeNull();
    expect(suppression?.reason).toBe("unsubscribe");

    await prisma.suppressionList.deleteMany({ where: { email } });
    await prisma.lead.deleteMany({ where: { id: createRes.body.id } });
})

it("rejects consent timestamps without a recorded consent source", async () => {
    const response = await request(app)
        .post("/leads")
        .set("Authorization", authorization)
        .send({
            email: `missing-source-${Date.now()}@example.com`,
            name: "No Source",
            company: "Example Corp",
            consentAt: new Date().toISOString(),
        });

    expect(response.status).toBe(400);
})
})
