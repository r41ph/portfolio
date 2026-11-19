import { rateLimit } from "express-rate-limit";

export const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/**
 * Brute-force protection for POST /auth/login: LOGIN_LIMIT failed attempts per
 * IP per 15 minutes. Created per app instance so tests don't share counters.
 */
export function createLoginLimiter() {
  return rateLimit({
    windowMs: LOGIN_WINDOW_MS,
    limit: LOGIN_LIMIT,
    skipSuccessfulRequests: true,
    // Don't infer success from the status code (failed logins may still be
    // 2xx): only a login the handler explicitly marked as successful is skipped.
    requestWasSuccessful: (_req, res) => res.locals.loginSucceeded === true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many login attempts. Try again later." }
  });
}
