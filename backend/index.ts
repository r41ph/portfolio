import { getMissingEnv, requireEnv } from "./utils/env";
import { connectDb } from "./utils/database";
import { createApp } from "./app";

const missingEnv = getMissingEnv();
if (missingEnv.length) {
  console.error(
    `Missing required environment variables: ${missingEnv.join(", ")}. ` +
      "See backend/.env.example."
  );
  process.exit(1);
}

connectDb(requireEnv("MONGODB_URI"))
  .then(() => {
    createApp().listen(process.env.PORT || 3000);
  })
  .catch((error) => {
    console.error("Failed to connect to MongoDB", error);
    process.exit(1);
  });
