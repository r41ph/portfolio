import { beforeEach, describe, expect, test } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { getDb } from "../utils/database";
import { createJSONToken } from "../utils/auth";
import { useTestDb } from "../test/db";

useTestDb();

const seed = { stack: ["React"], siteType: ["website"], projectType: ["work"] };

beforeEach(async () => {
  await getDb()
    .collection("formOptions")
    .insertOne({ ...seed });
});

function post(path: string, option: unknown) {
  return request(createApp())
    .post(path)
    .set("Cookie", `token=${createJSONToken("tester")}`)
    .set("Content-Type", "application/json")
    .send(JSON.stringify({ option }));
}

async function currentOptions() {
  const doc = await getDb()
    .collection("formOptions")
    .findOne({}, { projection: { _id: 0 } });
  return doc;
}

const badOptions: [string, unknown][] = [
  ["operator as type", { type: "$where", value: "x" }],
  ["unknown field", { type: "password", value: "x" }],
  ["dotted path", { type: "stack.0", value: "x" }],
  ["prototype key", { type: "__proto__", value: "x" }],
  ["object type", { type: { $ne: null }, value: "x" }],
  ["$each modifier value", { type: "stack", value: { $each: ["a", "b"] } }],
  ["object value", { type: "stack", value: { $ne: null } }],
  ["array value", { type: "stack", value: ["a"] }],
  ["number value", { type: "stack", value: 1 }],
  ["empty value", { type: "stack", value: "   " }],
  ["missing option", undefined]
];

describe.each(["/data/add/form/option", "/data/delete/form/option"])(
  "POST %s",
  (path) => {
    test.each(badOptions)("rejects %s with 400", async (_label, option) => {
      const res = await post(path, option);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: "Invalid option" });
      expect(await currentOptions()).toEqual(seed);
    });
  }
);

describe("valid options", () => {
  test.each(["stack", "siteType", "projectType"])(
    "adds a value to %s",
    async (type) => {
      const res = await post("/data/add/form/option", {
        type,
        value: "  New  "
      });

      expect(res.status).toBe(200);
      const options = await currentOptions();
      expect(options?.[type]).toContain("New");
    }
  );

  test("deletes a value and returns the updated options", async () => {
    const res = await post("/data/delete/form/option", {
      type: "stack",
      value: "React"
    });

    expect(res.status).toBe(200);
    expect(res.body.stack).toEqual([]);
  });
});
