
const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("./src/app");
const pool = require("./src/config/db");

const testEmail = `sweety-test-${process.pid}@example.com`;
const readingDate = "2026-12-10";

let token;
let userId;
let readingId;

test("Sweety API integration tests", async (t) => {

  await t.test("Register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: testEmail,
        password: "TestPassword123"
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);

    token = response.body.token;
    userId = response.body.user.id;

    assert.ok(token);
    assert.ok(userId);
  });

  await t.test("Login successfully", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testEmail,
        password: "TestPassword123"
      });

    assert.equal(response.status, 200);
    assert.ok(response.body.token);
  });

  await t.test("Reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/readings");

    assert.equal(response.status, 401);
  });

  await t.test("Add a glucose reading", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        reading_date: readingDate,
        time_slot: "morning",
        glucose_value: 110
      });

    assert.equal(response.status, 201);
    assert.equal(response.body.reading.glucose_value, 110);

    readingId = response.body.reading.id;
  });

  await t.test("Reject duplicate time slots", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        reading_date: readingDate,
        time_slot: "morning",
        glucose_value: 120
      });

    assert.equal(response.status, 409);
  });

  await t.test("Reject invalid glucose values", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        reading_date: readingDate,
        time_slot: "after_breakfast",
        glucose_value: 700
      });

    assert.equal(response.status, 400);
  });

  await t.test("Reject future dates", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        reading_date: "2099-01-01",
        time_slot: "after_breakfast",
        glucose_value: 120
      });

    assert.equal(response.status, 400);
  });

  await t.test("View own readings", async () => {
    const response = await request(app)
      .get("/api/readings")
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.ok(response.body.readings.some(
      (reading) => String(reading.id) === String(readingId)
    ));
  });

  await t.test("Edit a glucose reading", async () => {
    const response = await request(app)
      .put(`/api/readings/${readingId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        reading_date: readingDate,
        time_slot: "morning",
        glucose_value: 125
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.reading.glucose_value, 125);
  });

  await t.test("Generate daily report", async () => {
    const response = await request(app)
      .get(`/api/reports/daily?date=${readingDate}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.summary.count, 1);
    assert.equal(response.body.summary.average, 125);
  });

  await t.test("Generate month-to-date report", async () => {
    const response = await request(app)
      .get(`/api/reports/month-to-date?date=${readingDate}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.dateRange.startDate, "2026-12-01");
  });

  await t.test("Generate previous monthly report", async () => {
    const response = await request(app)
      .get(`/api/reports/monthly?date=${readingDate}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
    assert.equal(response.body.dateRange.startDate, "2026-11-01");
    assert.equal(response.body.dateRange.endDate, "2026-11-30");
  });

  await t.test("Delete a glucose reading", async () => {
    const response = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 200);
  });
});

after(async () => {
  try {
    if (userId) {
      await pool.query(
        "DELETE FROM users WHERE id = $1",
        [userId]
      );
    }
  } finally {
    await pool.end();
  }
});
