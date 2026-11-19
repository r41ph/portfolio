import type { CookieOptions } from "express";

export const TOKEN_COOKIE = "token";

/**
 * Attributes shared by setting and clearing the session cookie. Browsers only
 * replace (and so clear) a cookie when domain, path, secure and sameSite match.
 */
export function tokenCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    domain: process.env.NODE_ENV === "production" ? ".ralph.es" : "localhost"
  };
}

/** Matches the JWT lifetime in utils/auth.ts. */
export const TOKEN_MAX_AGE_MS = 60 * 60 * 1000;
