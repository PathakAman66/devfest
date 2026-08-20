# GDG Noida — DevFest 2026 Web Team Submission

**Aman Pathak** — both tracks

This repo contains working submissions for both the Frontend and Backend
challenges from the Web Team task brief.

```
devfest-submission/
├── frontend/     — Track 1: Interactive landing page
│   ├── index.html
│   └── README.md
└── backend/      — Track 2: Feedback Engine API
    ├── package.json
    ├── .env.example
    ├── README.md
    └── src/
        ├── index.js
        ├── db/
        ├── middleware/
        └── routes/
```

---

## Track 1 — Frontend: "The Interactive Experience"

A single-page, dark-mode/glassmorphic DevFest landing page. The signature
piece is a **real, working terminal** embedded in the page — type `help`,
`whoami`, `badge`, or `register` and it responds live, doubling as the
brief's required "live widget."

- Fluid interactions via GSAP: staggered hero reveal, scroll-triggered
  section reveals, 3D tilt-on-hover speaker cards
- Type system: Space Grotesk (display) + Inter (body) + JetBrains Mono
  (terminal/data)
- Zero build step — one `index.html`, GSAP + fonts loaded from CDN
- Respects `prefers-reduced-motion`, visible keyboard focus, responsive to mobile

**Run it:** open `frontend/index.html` directly, or `npx serve frontend`
**Deploy:** drag-and-drop onto Vercel/Netlify, no build command needed

Full detail: [`frontend/README.md`](./frontend/README.md)

---

## Track 2 — Backend: "The Feedback Engine"

A self-contained feedback API — no third-party form tool — built to
actually hold up at DevFest scale.

- **Dynamic schema:** one submission = an array of `{question_id, type, value}`
  responses, so rating (1-5), NPS (0-10), free text, and file uploads all
  flow through the same engine without per-question database tables
- **Reliability:** per-IP rate limiting on the submit endpoint (the one
  that gets hit hardest right after a session ends), strict payload size
  caps, SQLite in WAL mode for safe concurrent writes
- **Sanitization:** all text stripped of HTML before storage, file uploads
  restricted by type/size and renamed server-side (client filenames are
  never trusted)
- **Privacy:** raw IPs are never stored, only a salted hash — enough to
  rate-limit and catch abuse, not enough to identify anyone

**Run it:**
```bash
cd backend
npm install
cp .env.example .env
npm start
```
**Deploy:** Railway or Render (needs a persistent process — avoid pure
serverless here since SQLite + file uploads need a stable filesystem)

Full API reference and endpoint examples: [`backend/README.md`](./backend/README.md)

---

## A note on how these were built

Both were scoped and written against the task brief's requirements
directly. The backend intentionally uses raw SQL over an ORM so the
dynamic-schema design stays visible and auditable rather than hidden
behind abstraction — and so a future move to Postgres for higher
concurrency wouldn't require restructuring the validation or route logic.
