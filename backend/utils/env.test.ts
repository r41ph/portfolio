import { describe, expect, test } from "vitest";
import { getMissingEnv, requireEnv } from "./env";

describe("getMissingEnv", () => {
  test("lists every required variable that is missing or empty", () => {
    expect(getMissingEnv({ JWT_KEY: "" })).toEqual(["MONGODB_URI", "JWT_KEY"]);
  });

  test("returns an empty list when everything is set", () => {
    expect(
      getMissingEnv({ JWT_KEY: "k", MONGODB_URI: "mongodb://localhost/x" })
    ).toEqual([]);
  });
});

describe("requireEnv", () => {
  test("throws a descriptive error when the variable is missing", () => {
    const original = process.env.MONGODB_URI;
    delete process.env.MONGODB_URI;
    try {
      expect(() => requireEnv("MONGODB_URI")).toThrow(
        "Missing required environment variable: MONGODB_URI"
      );
    } finally {
      if (original !== undefined) process.env.MONGODB_URI = original;
    }
  });

  test("returns the value when set", () => {
    expect(requireEnv("JWT_KEY")).toBe(process.env.JWT_KEY);
  });
});
