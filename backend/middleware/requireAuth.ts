import type { RequestHandler } from "express";
import type { JwtPayload } from "jsonwebtoken";
import { validateJSONToken } from "../utils/auth.js";

/**
 * Rejects the request with 401 unless the httpOnly `token` cookie holds a
 * valid, unexpired JWT. On success the decoded payload is on `res.locals.user`.
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  const token: unknown = req.cookies?.token;
  if (typeof token !== "string" || !token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const payload = validateJSONToken(token);
    if (!payload || typeof payload === "string") {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.locals.user = payload as JwtPayload & { username: string };
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
};
