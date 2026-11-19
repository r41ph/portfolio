import { getDb } from "../utils/database";
import express from "express";
import bcrypt from "bcryptjs";
import { body, validationResult } from "express-validator";
import { createJSONToken, validateJSONToken } from "../utils/auth";
import {
  TOKEN_COOKIE,
  TOKEN_MAX_AGE_MS,
  tokenCookieOptions
} from "../utils/cookies";

export const router = express.Router();

const INVALID_CREDENTIALS = "Invalid username or password";

router.post(
  "/login",
  // Only plain non-empty strings reach the query, so operator objects like
  // { "$ne": null } can't be used for NoSQL injection.
  body("username").isString().notEmpty(),
  body("password").isString().notEmpty(),
  async (req, res) => {
    if (!validationResult(req).isEmpty()) {
      res.status(400).json({ error: "Invalid request" });
      return;
    }
    const { username, password } = req.body as {
      username: string;
      password: string;
    };

    try {
      const dbUser = await getDb()
        .collection<{ username: string; password: string }>("users")
        .findOne({ username });

      const isPasswordCorrect =
        !!dbUser && (await bcrypt.compare(password, dbUser.password));

      if (!dbUser || !isPasswordCorrect) {
        // TODO(Phase 2): respond 401 once the frontend handles it.
        res.status(200).json({ error: INVALID_CREDENTIALS });
        return;
      }

      const token = createJSONToken(dbUser.username);
      res.cookie(TOKEN_COOKIE, token, {
        ...tokenCookieOptions(),
        maxAge: TOKEN_MAX_AGE_MS
      });
      res.locals.loginSucceeded = true; // read by the login rate limiter
      res.json({ username: dbUser.username });
    } catch (error) {
      console.error("Login failed", error);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

router.get("/login/status", (req, res) => {
  const token: unknown = req.cookies?.[TOKEN_COOKIE];
  if (typeof token !== "string" || !token) {
    res.status(401).send("Unauthorized");
    return;
  }
  try {
    res.status(200).json(!!validateJSONToken(token));
  } catch {
    res.status(401).send("Unauthorized");
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(TOKEN_COOKIE, tokenCookieOptions());
  res.sendStatus(200);
});
