---
paths:
  - "frontend/**"
---

# Frontend rules

- **API:** call the backend only through the shared `api` axios instance (`src/utils/api.ts`). Dashboard and auth calls pass `{ withCredentials: true }` as the axios **config** argument — never inside the request body.
- **Auth state:** the JWT lives only in the server's httpOnly cookie. Never read or write `document.cookie`, and never store tokens in `localStorage`/`sessionStorage`.
- **Secrets:** anything prefixed `VITE_` is bundled into public JS. Never put API keys or tokens there — proxy through the backend.
- **Types:** don't import from `backend/` by relative path; shared types belong in `frontend/types/`.
- **Components:** new UI components get a colocated `*.test.tsx` and a story in `src/stories/components/`.
- **Accessibility:** interactive elements are keyboard reachable and labelled; keep the Storybook a11y addon clean.
- **Styling:** follow the existing pattern of the file you're editing until the styling decision (SPEC D3) is made; don't introduce a new styling approach.
