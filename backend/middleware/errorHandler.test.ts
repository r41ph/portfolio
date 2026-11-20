import { afterEach, describe, expect, test, vi } from "vitest";
import request from "supertest";
import { createApp } from "../app";

// No useTestDb(): the database is never connected in this file, so any route
// that touches it fails — which is what these tests need.

afterEach(() => {
  vi.restoreAllMocks();
});

describe("central error handling", () => {
  test.each(["/data/works", "/data/labs", "/data/form/options"])(
    "GET %s returns a generic 500 and logs the cause when the DB fails",
    async (path) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});

      const res = await request(createApp()).get(path);

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: "Internal server error" });
      expect(res.text).not.toMatch(/Database not connected|at .*\.ts/);
      expect(log).toHaveBeenCalled();
    }
  );

  test("malformed JSON returns a 400 JSON error instead of an HTML page", async () => {
    const res = await request(createApp())
      .post("/auth/login")
      .set("Content-Type", "application/json")
      .send('{"username": ');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Bad request" });
  });

  test("unknown routes return a 404 JSON error", async () => {
    const res = await request(createApp()).get("/nope");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Not found" });
  });
});
