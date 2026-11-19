import { beforeEach, describe, expect, test } from "vitest";
import bcrypt from "bcryptjs";
import request from "supertest";
import { createApp } from "../app";
import { getDb } from "../utils/database";
import { useTestDb } from "../test/db";
import { LOGIN_LIMIT } from "./rateLimit";

useTestDb();

const USER = { username: "ralph", password: "right" };

beforeEach(async () => {
  await getDb()
    .collection("users")
    .insertOne({
      username: USER.username,
      password: await bcrypt.hash(USER.password, 4)
    });
});

describe("login rate limit", () => {
  test(`returns 429 after ${LOGIN_LIMIT} failed attempts`, async () => {
    const app = createApp();
    for (let i = 0; i < LOGIN_LIMIT; i++) {
      const res = await request(app)
        .post("/auth/login")
        .send({ username: USER.username, password: "wrong" });
      expect(res.status).not.toBe(429);
    }

    const blocked = await request(app).post("/auth/login").send(USER);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: "Too many login attempts. Try again later."
    });
    expect(blocked.headers["set-cookie"]).toBeUndefined();
  });

  test("successful logins don't count towards the limit", async () => {
    const app = createApp();
    for (let i = 0; i < LOGIN_LIMIT + 2; i++) {
      const res = await request(app).post("/auth/login").send(USER);
      expect(res.status).toBe(200);
      // The limiter un-counts a successful request asynchronously after the
      // response finishes; let that settle before the next request.
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  });
});
