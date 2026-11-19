import { afterAll, beforeAll, beforeEach } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { closeDb, connectDb, getDb } from "../utils/database";

/**
 * Registers hooks that give the test file a fresh in-memory MongoDB
 * (single-node replica set, so transactions work). Collections are emptied
 * before every test.
 */
export function useTestDb() {
  let replSet: MongoMemoryReplSet;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await connectDb(replSet.getUri(), "portfolio-test");
  }, 120_000);

  afterAll(async () => {
    await closeDb();
    await replSet?.stop();
  });

  beforeEach(async () => {
    const collections = await getDb().collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });
}
