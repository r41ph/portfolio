import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach } from "vitest";
import { closeDb, connectDb, getDb } from "../utils/database";

/**
 * Registers hooks that connect the test file to its own database on the shared
 * in-memory replica set (started in test/globalSetup.ts). Collections are
 * emptied before every test; the database is dropped afterwards.
 */
export function useTestDb() {
  beforeAll(async () => {
    const uri = process.env.TEST_MONGO_URI;
    if (!uri) {
      throw new Error(
        "TEST_MONGO_URI not set: is test/globalSetup.ts configured?"
      );
    }
    await connectDb(uri, `test-${randomUUID()}`);
  });

  afterAll(async () => {
    await getDb().dropDatabase();
    await closeDb();
  });

  beforeEach(async () => {
    const collections = await getDb().collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  });
}
