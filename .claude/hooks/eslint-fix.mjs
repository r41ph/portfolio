#!/usr/bin/env node
// PostToolUse hook: run `eslint --fix` on the TS/TSX file Claude just edited.
// Remaining lint errors are reported back to Claude (exit 2) without blocking the edit.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

const file = input?.tool_input?.file_path;
if (typeof file !== "string" || !/\.(ts|tsx)$/.test(file) || !existsSync(file)) {
  process.exit(0);
}

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const rel = path.relative(root, file);
if (rel.startsWith("..") || rel.includes("node_modules") || rel.includes(`${path.sep}dist${path.sep}`)) {
  process.exit(0);
}

// Run from the owning workspace so its config and tsconfig resolve.
const workspace = ["frontend", "backend"].find((ws) => rel.startsWith(ws + path.sep));
const cwd = workspace ? path.join(root, workspace) : root;

// Only ever run the project's own eslint binary (never resolve via PATH/npx).
const eslintBin = path.join(root, "node_modules", ".bin", "eslint");
if (!existsSync(eslintBin)) {
  process.exit(0);
}

try {
  execFileSync(eslintBin, ["--fix", "--max-warnings", "0", file], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 60_000
  });
} catch (err) {
  const out = `${err.stdout ?? ""}${err.stderr ?? ""}`.trim();
  if (out) {
    process.stderr.write(`eslint reported problems in ${rel}:\n${out}\n`);
    process.exit(2);
  }
}
process.exit(0);
