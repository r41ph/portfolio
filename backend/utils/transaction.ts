import type { ClientSession, MongoClient } from "mongodb";
import { MongoServerError } from "mongodb";

// "Transaction numbers are only allowed on a replica set member or mongos"
const ILLEGAL_OPERATION = 20;

function transactionsUnsupported(error: unknown) {
  return error instanceof MongoServerError && error.code === ILLEGAL_OPERATION;
}

/**
 * Runs `work` in a transaction when the deployment supports it (Atlas, replica
 * sets). On a standalone server it runs without one, so local dev still works.
 */
export async function withOptionalTransaction<T>(
  client: MongoClient,
  work: (session?: ClientSession) => Promise<T>
): Promise<T> {
  const session = client.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    if (!transactionsUnsupported(error)) throw error;
    return work(undefined);
  } finally {
    await session.endSession();
  }
}
