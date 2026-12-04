import { Db, MongoClient } from "mongodb";

let client: MongoClient | undefined;
let db: Db | undefined;

/** Connect once at startup (or per test file). Rejects if the connection fails. */
export async function connectDb(uri: string, dbName?: string): Promise<Db> {
  client = new MongoClient(uri);
  await client.connect();
  db = client.db(dbName);
  return db;
}

export function getDb(): Db {
  if (!db) {
    throw new Error("Database not connected");
  }
  return db;
}

export function getClient(): MongoClient {
  if (!client) {
    throw new Error("Database not connected");
  }
  return client;
}

export async function closeDb(): Promise<void> {
  await client?.close();
  client = undefined;
  db = undefined;
}
