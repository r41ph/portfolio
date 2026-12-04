import jwt from "jsonwebtoken";
import { requireEnv } from "./env.js";
const { sign, verify } = jwt;

export function createJSONToken(username: string) {
  return sign({ username }, requireEnv("JWT_KEY"), { expiresIn: "1h" });
}

export function validateJSONToken(token: string | null | undefined) {
  if (token) {
    return verify(token, requireEnv("JWT_KEY"));
  }
  return false;
}
