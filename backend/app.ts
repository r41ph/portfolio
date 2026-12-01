import express from "express";
import compression from "compression";
import cors from "cors";
import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { createLoginLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

import { router as dataRoutes } from "./routes/dataRoutes.js";
import { router as authRoutes } from "./routes/authRoutes.js";
import { createImageRouter } from "./routes/imageRoutes.js";

export const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:6006",
  "https://portfolio-3jqf.onrender.com",
  "https://ralph.es"
];

/** Builds the Express app without connecting to the DB or listening, so tests can import it. */
export function createApp() {
  const app = express();
  if (process.env.NODE_ENV === "production") {
    // Render terminates TLS one proxy hop in front of the app. Trust exactly
    // that hop so req.ip (used by the rate limiter) is the real client IP and
    // can't be spoofed with extra X-Forwarded-For entries.
    app.set("trust proxy", 1);
  }
  app.use(compression());
  app.use(helmet());
  app.use(cookieParser());

  // Set the MIME type for JavaScript files
  app.use((req, res, next) => {
    if (req.path.endsWith(".js")) {
      res.type("application/javascript");
    }
    next();
  });

  app.use(bodyParser.json());

  // One CORS policy for the whole API: known origins only, with cookies.
  // The cors middleware also answers preflight (OPTIONS) requests.
  const corsPolicy = cors({
    origin: allowedOrigins,
    optionsSuccessStatus: 200,
    credentials: true
  });
  app.use("/auth", corsPolicy);
  app.use("/data", corsPolicy);

  app.post("/auth/login", createLoginLimiter());
  app.use("/auth", authRoutes);
  app.use("/data/images", createImageRouter());
  app.use("/data", dataRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
