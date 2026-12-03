import { getDbName, getMissingEnv, requireEnv } from "./utils/env.js";
import { connectDb } from "./utils/database.js";
import { createApp } from "./app.js";

const missingEnv = getMissingEnv();
if (missingEnv.length) {
  console.error(
    `Missing required environment variables: ${missingEnv.join(", ")}. ` +
      "See backend/.env.example."
  );
  process.exit(1);
}

connectDb(requireEnv("MONGODB_URI"), getDbName())
  .then(() => {
    createApp().listen(process.env.PORT || 3000);
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB", error);
    process.exit(1);
  });
