import { beforeEach, describe, expect, test } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { getDb } from "../utils/database";
import { createJSONToken } from "../utils/auth";
import { useTestDb } from "../test/db";

useTestDb();

const validProject = {
  projectType: "lab",
  name: "Test lab",
  image: "lab.png",
  stack: "React,CSS",
  position: "1"
};

const mutatingRoutes = [
  { path: "/data/add/project", body: validProject, okStatus: 201 },
  {
    path: "/data/add/form/option",
    body: { option: { type: "stack", value: "Svelte" } },
    okStatus: 200
  },
  {
    path: "/data/delete/form/option",
    body: { option: { type: "stack", value: "React" } },
    okStatus: 200
  }
];

beforeEach(async () => {
  await getDb()
    .collection("formOptions")
    .insertOne({ stack: ["React"], siteType: [], projectType: [] });
});

describe.each(mutatingRoutes)("POST $path", ({ path, body, okStatus }) => {
  test("401 and no DB change without a token", async () => {
    const before = await getDb().collection("formOptions").findOne({});

    const res = await request(createApp()).post(path).send(body);

    expect(res.status).toBe(401);
    expect(await getDb().collection("formOptions").findOne({})).toEqual(before);
    expect(await getDb().collection("labs").countDocuments()).toBe(0);
  });

  test("401 with an invalid token", async () => {
    const res = await request(createApp())
      .post(path)
      .set("Cookie", "token=garbage")
      .send(body);

    expect(res.status).toBe(401);
  });

  test("succeeds with a valid token", async () => {
    const res = await request(createApp())
      .post(path)
      .set("Cookie", `token=${createJSONToken("tester")}`)
      .send(body);

    expect(res.status).toBe(okStatus);
  });
});
