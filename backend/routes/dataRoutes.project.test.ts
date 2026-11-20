import { describe, expect, test } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { getDb } from "../utils/database";
import { createJSONToken } from "../utils/auth";
import { useTestDb } from "../test/db";

useTestDb();

const base = {
  projectType: "lab",
  name: "New project",
  image: "new.png",
  stack: "React, CSS",
  position: "1"
};

function addProject(body: Record<string, unknown>) {
  return request(createApp())
    .post("/data/add/project")
    .set("Cookie", `token=${createJSONToken("tester")}`)
    .set("Content-Type", "application/json")
    .send(JSON.stringify(body));
}

async function names(collection: "works" | "labs") {
  const docs = await getDb()
    .collection(collection)
    .find()
    .sort({ position: 1 })
    .toArray();
  return docs.map((d) => [d.name, d.position]);
}

describe("POST /data/add/project — validation", () => {
  test.each([
    ["projectType 'workshop'", { projectType: "workshop" }],
    ["projectType 'mylab'", { projectType: "mylab" }],
    ["siteType 'e-commerce-store'", { siteType: "e-commerce-store" }],
    ["siteType 'my website'", { siteType: "my website" }],
    ["non-string stack", { stack: ["React"] }],
    ["object name", { name: { $gt: "" } }],
    ["position 0", { position: "0" }]
  ])("rejects %s with 400 and field errors", async (_label, override) => {
    const res = await addProject({ ...base, ...override });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Invalid project");
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThan(0);
    expect(await getDb().collection("labs").countDocuments()).toBe(0);
  });

  test.each([
    ["Work", "works"],
    ["WORK", "works"],
    ["Lab", "labs"],
    ["lab", "labs"]
  ])("projectType %s goes to %s", async (projectType, collection) => {
    const res = await addProject({ ...base, projectType });

    expect(res.status).toBe(201);
    expect(await names(collection as "works" | "labs")).toEqual([
      ["New project", 101]
    ]);
  });

  test("normalises siteType to lowercase", async () => {
    await addProject({ ...base, siteType: "E-Commerce" });

    const doc = await getDb().collection("labs").findOne({});
    expect(doc?.siteType).toBe("e-commerce");
  });

  test("stores only known fields", async () => {
    const res = await addProject({
      ...base,
      _id: "attacker-chosen-id",
      isAdmin: true,
      source: "add-project-form",
      $where: "1"
    });

    expect(res.status).toBe(201);
    const doc = await getDb().collection("labs").findOne({});
    expect(Object.keys(doc ?? {}).sort()).toEqual(
      ["_id", "image", "name", "position", "stack"].sort()
    );
    expect(doc?._id).not.toBe("attacker-chosen-id");
    expect(doc?.stack).toEqual(["React", "CSS"]);
  });
});

describe("POST /data/add/project — positions", () => {
  async function seed() {
    await getDb()
      .collection("labs")
      .insertMany([
        { name: "A", position: 101 },
        { name: "B", position: 105 },
        { name: "C", position: 110 }
      ]);
  }

  test("inserts at the chosen position and renumbers without gaps", async () => {
    await seed();

    const res = await addProject({ ...base, position: "2" });

    expect(res.status).toBe(201);
    expect(await names("labs")).toEqual([
      ["A", 101],
      ["New project", 102],
      ["B", 103],
      ["C", 104]
    ]);
  });

  test("a position past the end appends", async () => {
    await seed();

    await addProject({ ...base, position: "99" });

    expect(await names("labs")).toEqual([
      ["A", 101],
      ["B", 102],
      ["C", 103],
      ["New project", 104]
    ]);
  });
});
