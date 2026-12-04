import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../app";
import { getDb } from "../utils/database";
import { useTestDb } from "../test/db";

useTestDb();

const USER = { username: "ralph", password: "correct horse battery" };

beforeEach(async () => {
  await getDb()
    .collection("users")
    .insertOne({
      username: USER.username,
      password: await bcrypt.hash(USER.password, 4)
    });
});

function login(body: unknown) {
  return request(createApp())
    .post("/auth/login")
    .set("Content-Type", "application/json")
    .send(JSON.stringify(body));
}

describe("POST /auth/login", () => {
  test("returns only the username on success", async () => {
    const res = await login(USER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ username: USER.username });
    expect(res.body).not.toHaveProperty("password");
    expect(res.body).not.toHaveProperty("token");
    expect(res.body).not.toHaveProperty("_id");
  });

  test("sets the token only as an httpOnly, secure cookie", async () => {
    const res = await login(USER);
    const cookie = ([] as string[]).concat(res.headers["set-cookie"])[0];

    expect(cookie).toMatch(/^token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=None/i);
  });

  test.each([
    ["a wrong password", { ...USER, password: "wrong" }],
    ["an unknown user", { username: "nobody", password: USER.password }]
  ])("returns 401 for %s", async (_label, body) => {
    const res = await login(body);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Invalid username or password" });
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  describe("timing", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    // Skipping bcrypt for unknown users would make them answer faster,
    // letting response time reveal which usernames exist.
    test.each([
      ["a wrong password", { ...USER, password: "wrong" }],
      ["an unknown user", { username: "nobody", password: USER.password }]
    ])("runs exactly one bcrypt compare for %s", async (_label, body) => {
      const compare = vi.spyOn(bcrypt, "compare");

      const res = await login(body);

      expect(res.status).toBe(401);
      expect(compare).toHaveBeenCalledTimes(1);
    });
  });

  test.each([
    ["username operator", { username: { $ne: null }, password: USER.password }],
    ["password operator", { username: USER.username, password: { $ne: null } }],
    ["username regex", { username: { $regex: ".*" }, password: "x" }],
    ["username array", { username: [USER.username], password: USER.password }],
    ["missing password", { username: USER.username }],
    ["empty username", { username: "", password: USER.password }]
  ])("rejects %s with 400", async (_label, body) => {
    const res = await login(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid request" });
    expect(res.headers["set-cookie"]).toBeUndefined();
  });
});

describe("GET /auth/login/status", () => {
  test("401 with a generic body for an invalid token", async () => {
    const res = await request(createApp())
      .get("/auth/login/status")
      .set("Cookie", "token=not-a-jwt");

    expect(res.status).toBe(401);
    expect(res.text).not.toMatch(/jwt|malformed/i);
  });
});

describe("POST /auth/logout", () => {
  test("clears the cookie with the same attributes it was set with", async () => {
    const res = await request(createApp()).post("/auth/logout");
    const cookie = ([] as string[]).concat(res.headers["set-cookie"])[0];

    expect(res.status).toBe(200);
    expect(cookie).toMatch(/^token=;/);
    expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=None/i);
    expect(cookie).toMatch(/Path=\//);
  });
});
