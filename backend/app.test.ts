import { describe, expect, test } from "vitest";
import request from "supertest";
import { createApp } from "./app";
import { getDb } from "./utils/database";
import { useTestDb } from "./test/db";

useTestDb();

describe("app", () => {
  test("GET /data/works returns works sorted by position", async () => {
    await getDb()
      .collection("works")
      .insertMany([
        { name: "Second", position: 102 },
        { name: "First", position: 101 }
      ]);

    const res = await request(createApp()).get("/data/works");

    expect(res.status).toBe(200);
    expect(res.body.works.map((w: { name: string }) => w.name)).toEqual([
      "First",
      "Second"
    ]);
  });

  test("sets security headers via helmet in every environment", async () => {
    const res = await request(createApp()).get("/data/works");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
