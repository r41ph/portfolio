import { MongoMemoryReplSet } from "mongodb-memory-server";

// One in-memory replica set for the whole run (transactions need a replica set).
// Each test file uses its own database on it (see test/db.ts).
export default async function setup() {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.TEST_MONGO_URI = replSet.getUri();
  return async () => {
    await replSet.stop();
  };
}
