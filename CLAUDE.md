# CLAUDE.md

Personal portfolio for a Senior Frontend Engineer — live at https://ralph.es, Storybook at https://ralph.es/storybook.

npm workspaces:
- `frontend/` — React + Vite SPA. Public pages (`src/portfolio/`), authenticated admin (`src/dashboard/`), component library (`src/components/` + Storybook in `src/stories/`).
- `backend/` — Express + MongoDB API (`/auth/*`, `/data/*`). JWT in an httpOnly `token` cookie.

Active work: `SPEC.md` (objective, findings, decisions) → `tasks/plan.md` → `tasks/todo.md`. Read the relevant section before starting a task; update `tasks/todo.md` as tasks complete.

## Commands
Run from the repo root (Node 24, npm 11).

```
npm ci                                 # install all workspaces
npm start                              # frontend :5173 + backend :3000
npm run lint -w frontend               # eslint (max-warnings 0)
cd frontend && npx tsc --noEmit        # typecheck frontend
cd frontend && npx vitest run          # frontend tests (Vitest + RTL + MSW)
npm run build -w frontend              # vite build + storybook
cd backend && npx eslint . --ext ts    # backend lint
cd backend && npx tsc --noEmit         # typecheck backend
cd backend && npx vitest run           # backend tests (in-memory Mongo, no .env needed)
```
<!-- Phase 4 replaces these with root `npm run lint|typecheck|test|build`. Update this block then. -->

Backend needs `backend/.env` (see `backend/.env.example`). Never read or print it.

## Workflow
- Work on the current feature branch. **Never `git push`** or write to any remote.
- One commit per logical change, imperative subject (`Require auth on data write routes`).
- Before committing: lint, typecheck and tests for every workspace you touched. Don't commit red — chain `git commit` after the checks with `&&` so a failure blocks it.
- Run vitest from inside the workspace directory; config paths are relative to it.
- Bug fix → write the failing test first, then fix.
- Ask before: adding dependencies, changing deploy/hosting config, rewriting git history, deleting or skipping tests.
- Never weaken lint/tsc settings, add `eslint-disable`/`@ts-ignore`, or skip tests to get to green — fix the cause or ask.
- Edit files with Edit/Write, not shell redirection or `sed -i`.
- Grep for usages before deleting a file or dependency.

Area-specific rules live in `.claude/rules/` and load automatically for matching paths.
