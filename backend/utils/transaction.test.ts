import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { MongoClient } from "mongodb";
import { MongoMemoryServer } from "mongodb-memory-server";
import { withOptionalTransaction } from "./transaction";

describe("withOptionalTransaction", () => {
  describe("on a replica set", () => {
    let client: MongoClient;
    beforeAll(async () => {
      client = await new MongoClient(
        process.env.TEST_MONGO_URI as string
      ).connect();
    });
    afterAll(() => client.close());

    test("commits on success", async () => {
      const coll = client.db("tx-commit").collection("items");
      await withOptionalTransaction(client, async (session) => {
        expect(session).toBeDefined();
        await coll.insertOne({ n: 1 }, { session });
      });
      expect(await coll.countDocuments()).toBe(1);
    });

    test("rolls back every write when the work throws", async () => {
      const coll = client.db("tx-rollback").collection("items");
      await coll.insertOne({ n: 0 });

      await expect(
        withOptionalTransaction(client, async (session) => {
          await coll.insertOne({ n: 1 }, { session });
          await coll.updateMany({}, { $inc: { n: 10 } }, { session });
          throw new Error("boom");
        })
      ).rejects.toThrow("boom");

      expect(await coll.find({}, { projection: { _id: 0 } }).toArray()).toEqual(
        [{ n: 0 }]
      );
    });
  });

  describe("on a standalone server", () => {
    let server: MongoMemoryServer;
    let client: MongoClient;
    beforeAll(async () => {
      server = await MongoMemoryServer.create();
      client = await new MongoClient(server.getUri()).connect();
    }, 120_000);
    afterAll(async () => {
      await client.close();
      await server.stop();
    });

    test("falls back to running without a transaction", async () => {
      const coll = client.db("standalone").collection("items");

      await withOptionalTransaction(client, async (session) => {
        await coll.insertOne({ n: 1 }, { session });
      });

      expect(await coll.countDocuments()).toBe(1);
    });
  });
});
