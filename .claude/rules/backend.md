---
paths:
  - "backend/**"
---

# Backend rules

- **Auth:** every route that mutates data uses the `requireAuth` middleware. No exceptions, including "temporary" routes.
- **CORS:** only `allowedOrigins` with `credentials: true`. Never bare `cors()`.
- **Validation:** validate every `req.body` field with express-validator before it reaches Mongo. Values used in queries or as field names must be checked for type (string) and, for field names, against an allowlist. Never spread `req.body` into a query or update operator.
- **Responses:** errors are `{ error: string }` with the correct status (400 validation, 401 auth, 404, 429, 500). Never send raw error objects, stack traces or `err.message` to the client — log details with `console.error` on the server.
- **Never return secrets:** no password hashes, tokens or whole DB documents in response bodies. Pick fields explicitly.
- **Config:** read env only through `utils/env.ts` (fail fast if required vars are missing). No connection strings, keys or hosts hard-coded in source.
- **Cookies:** use the shared cookie options for both `res.cookie` and `res.clearCookie`.
- **Async:** `async/await` in new code; every handler either sends a response or calls `next(err)`.
- **Tests:** route behaviour is tested with supertest against the exported `app` and an in-memory Mongo; colocate as `*.test.ts`.
