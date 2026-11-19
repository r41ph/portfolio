import mongodb, { Db } from "mongodb";
import { requireEnv } from "./env";

const client = mongodb.MongoClient;

let _db: Db;

export const mongoConnect = (callback) => {
  client
    .connect(requireEnv("MONGODB_URI"))
    .then((result) => {
      _db = result.db();
      callback(result);
    })
    .catch((error) => {
      console.error(error);
      throw error;
    });
};

export const getDb = () => {
  if (_db) {
    return _db;
  }
  throw "No database found!";
};
