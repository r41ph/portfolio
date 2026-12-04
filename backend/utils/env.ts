import dotenv from "dotenv";

// Load backend/.env (npm workspace scripts run with cwd = backend/).
// Tests never read .env: they set the env they need in test/setup.ts.
if (process.env.NODE_ENV !== "test") {
  dotenv.config();
}

export const REQUIRED_ENV = ["MONGODB_URI", "JWT_KEY"] as const;
export type RequiredEnv = (typeof REQUIRED_ENV)[number];

export function getMissingEnv(
  env: NodeJS.ProcessEnv = process.env
): RequiredEnv[] {
  return REQUIRED_ENV.filter((name) => !env[name]);
}

/** Optional integrations: features degrade gracefully when these are unset. */
export type OptionalEnv = "UNSPLASH_ACCESS_KEY";

export function optionalEnv(name: OptionalEnv): string | undefined {
  return process.env[name] || undefined;
}

/**
 * Database name, independent of the connection URI: hosted Mongo URLs
 * (e.g. Dokploy's internal one) often have no path, and the driver would
 * fall back to `test`.
 */
export function getDbName(env: NodeJS.ProcessEnv = process.env): string {
  return env.MONGODB_DB || "portfolio";
}

export function requireEnv(name: RequiredEnv): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
