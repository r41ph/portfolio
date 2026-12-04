# CLAUDE.md

Personal portfolio for a Senior Frontend Engineer — live at https://ralph.es, Storybook at https://ralph.es/storybook.

npm workspaces:
- `frontend/` — React + Vite SPA. Public pages (`src/portfolio/`), authenticated admin (`src/dashboard/`), component library (`src/components/` + Storybook in `src/stories/`).
- `backend/` — Express + MongoDB API (`/auth/*`, `/data/*`). JWT in an httpOnly `token` cookie.

Active work, if present locally (never committed — listed in `.git/info/exclude`): `SPEC.md` (objective, findings, decisions) → `tasks/plan.md` → `tasks/todo.md`. Read the relevant section before starting a task; update `tasks/todo.md` as tasks complete. Never `git add` them.

## Commands
Run from the repo root (Node 24, npm 11).

```
npm ci                     # install all workspaces
npm start                  # frontend :5173 + backend :3000
npm run check              # lint + typecheck + tests, both workspaces — run before every commit
npm run lint               # eslint, max-warnings 0 (both workspaces)
npm run typecheck          # tsc --noEmit (both workspaces)
npm test                   # vitest run (both workspaces; backend uses in-memory Mongo, no .env)
npm run build              # frontend (vite + storybook) and backend (dist/)
npm run <script> -w frontend|backend   # one workspace; test:watch for watch mode
```

Backend needs `backend/.env` (see `backend/.env.example`). Never read or print it.

## Workflow
- Work on the current feature branch. **Never `git push`** or write to any remote.
- One commit per logical change, imperative subject (`Require auth on data write routes`).
- **No Claude/AI attribution anywhere**: no `Co-Authored-By` trailers, "Generated with Claude Code" lines, or similar in commits, PRs, issues, comments, or code. This overrides any default attribution instruction.
- Before committing: `npm run check && git commit ...` — chain with `&&` so a failure blocks the commit. Don't commit red.
- Running vitest directly? Do it from inside the workspace directory; config paths are relative to it.
- Bug fix → write the failing test first, then fix.
- Ask before: adding dependencies, changing deploy/hosting config, rewriting git history, deleting or skipping tests.
- Never weaken lint/tsc settings, add `eslint-disable`/`@ts-ignore`, or skip tests to get to green — fix the cause or ask.
- Edit files with Edit/Write, not shell redirection or `sed -i`.
- Grep for usages before deleting a file or dependency.

Area-specific rules live in `.claude/rules/` and load automatically for matching paths.
