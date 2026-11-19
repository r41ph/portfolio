import { describe, expect, test } from "vitest";
import request from "supertest";
import { allowedOrigins, createApp } from "./app";
import { useTestDb } from "./test/db";

useTestDb();

const allowed = allowedOrigins[0];
const evil = "https://evil.example";

describe.each(["/data/works", "/auth/login/status"])("CORS on %s", (path) => {
  test("echoes an allowed origin with credentials", async () => {
    const res = await request(createApp()).get(path).set("Origin", allowed);

    expect(res.headers["access-control-allow-origin"]).toBe(allowed);
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  test("does not allow other origins", async () => {
    const res = await request(createApp()).get(path).set("Origin", evil);

    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("preflight for a write route", () => {
  test("allowed origin gets a credentialed preflight", async () => {
    const res = await request(createApp())
      .options("/data/add/project")
      .set("Origin", allowed)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "content-type");

    expect(res.status).toBeLessThan(300);
    expect(res.headers["access-control-allow-origin"]).toBe(allowed);
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  test("other origins get no CORS headers", async () => {
    const res = await request(createApp())
      .options("/data/add/project")
      .set("Origin", evil)
      .set("Access-Control-Request-Method", "POST");

    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
