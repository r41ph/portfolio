import { describe, expect, test } from "vitest";
import express from "express";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import request from "supertest";
import { requireAuth } from "./requireAuth";
import { createJSONToken } from "../utils/auth";

function appWithProtectedRoute() {
  const app = express();
  app.use(cookieParser());
  app.get("/protected", requireAuth, (_req, res) => {
    res.json({ user: res.locals.user?.username });
  });
  return app;
}

describe("requireAuth", () => {
  test("401 without a token cookie", async () => {
    const res = await request(appWithProtectedRoute()).get("/protected");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  test("401 with an invalid token", async () => {
    const res = await request(appWithProtectedRoute())
      .get("/protected")
      .set("Cookie", "token=not-a-jwt");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Unauthorized" });
  });

  test("401 with a token signed by another key", async () => {
    const forged = jwt.sign({ username: "attacker" }, "some-other-key");
    const res = await request(appWithProtectedRoute())
      .get("/protected")
      .set("Cookie", `token=${forged}`);

    expect(res.status).toBe(401);
  });

  test("401 with an expired token", async () => {
    const expired = jwt.sign(
      { username: "tester", exp: Math.floor(Date.now() / 1000) - 60 },
      process.env.JWT_KEY as string
    );
    const res = await request(appWithProtectedRoute())
      .get("/protected")
      .set("Cookie", `token=${expired}`);

    expect(res.status).toBe(401);
  });

  test("passes through with a valid token and exposes the user", async () => {
    const res = await request(appWithProtectedRoute())
      .get("/protected")
      .set("Cookie", `token=${createJSONToken("tester")}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: "tester" });
  });
});
