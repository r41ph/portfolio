---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "frontend/src/test-utils/**"
---

# Testing rules

- Vitest everywhere. Frontend: React Testing Library + MSW (`src/test-utils/`). Backend: supertest + in-memory Mongo.
- Query by role/label/text, not test ids or class names.
- Mock the network with MSW handlers, not by mocking `api`/axios.
- Tests must not depend on a local `.env` or a real database — set the env they need in setup.
- Security behaviour (auth, validation, response shape) is asserted explicitly, e.g. `expect(res.body).not.toHaveProperty("password")`.
- Never delete, skip (`.skip`, `.todo`) or loosen an assertion to make a suite pass without asking.
