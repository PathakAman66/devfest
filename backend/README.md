# DevFest Feedback Engine — Track 2 (Backend / Full-Stack)

## Problem

Third-party form tools (Google Forms, Typeform) don't give an event team
ownership of the data pipeline, can't easily mix answer types (a 1-5 rating,
an NPS score, free text, and a screenshot upload in one submission), and
have no way to enforce rate-limits or sanitize input before it reaches a
dashboard the whole team looks at.

## Solution

A small, self-contained feedback API purpose-built for DevFest:

- **Dynamic schema** — a submission is just an array of `{question_id, type, value}`
  responses, so the same engine handles a 1-5 rating, a 0-10 NPS score, free
  text, and file uploads without needing a new database table per question.
- **Reliability under load** — per-IP rate limiting on the submit endpoint
  (the one that gets hammered when 1,200 people finish a session at once),
  strict payload size limits, and SQLite in WAL mode for safe concurrent writes.
- **Input sanitization** — every text field is stripped of HTML before it's
  stored (protects any admin dashboard that later renders it), file uploads
  are type- and size-restricted and renamed server-side (never trust a
  client-supplied filename).
- **Privacy-conscious** — raw IP addresses are never stored, only a salted
  hash, just enough to rate-limit and spot abuse patterns.

## Project Structure

```
backend/
├── package.json
├── .env.example
└── src/
    ├── index.js              # server entrypoint, security middleware, error handling
    ├── db/
    │   ├── schema.sql        # dynamic-schema database design
    │   └── db.js             # SQLite connection (WAL mode)
    ├── middleware/
    │   ├── validate.js       # payload validation + sanitization
    │   ├── upload.js         # multer config (file type/size limits)
    │   └── rateLimit.js      # per-IP rate limiting
    └── routes/
        └── feedback.js       # POST /api/feedback, GET /api/feedback, GET /api/feedback/stats
```

## API

### `POST /api/feedback`
`multipart/form-data` request with:
- `payload` (required): JSON string —
  ```json
  {
    "session_tag": "track-1-talk-3",
    "responses": [
      { "question_id": "overall_rating", "type": "rating", "value": 5 },
      { "question_id": "nps_score", "type": "nps", "value": 9 },
      { "question_id": "comments", "type": "text", "value": "Great session!" }
    ]
  }
  ```
- Any file field named `file_<question_id>` (e.g. `file_screenshot`) is stored
  as a `file` response automatically.

### `GET /api/feedback?limit=50&offset=0`
Paginated raw submissions, for an internal dashboard.

### `GET /api/feedback/stats`
Aggregates: average rating, NPS score (promoters/passives/detractors), submission volume.

## Setup

```bash
cd backend
npm install
cp .env.example .env
npm start
```
Server runs on `http://localhost:4000`. Test it:
```bash
curl -X POST http://localhost:4000/api/feedback \
  -F 'payload={"responses":[{"question_id":"overall_rating","type":"rating","value":5}]}'

curl http://localhost:4000/api/feedback/stats
```

## Deploying (free-tier friendly)

**Railway or Render** work well here — both support a persistent Node
process (needed for SQLite + file uploads to work reliably; avoid pure
serverless platforms for this reason).

1. Push this `backend/` folder to a GitHub repo
2. Connect the repo on Railway/Render, set the root directory to `backend`
3. Set environment variables from `.env.example` in the platform's dashboard
4. Deploy — the platform auto-detects `npm start`

## Scaling note (honest limitation)

SQLite handles the write pattern here comfortably for a single-event scale
(hundreds to low thousands of concurrent submissions, given WAL mode +
rate-limiting). For a genuinely high-concurrency, multi-event, always-on
service, the next step would be swapping in Postgres — the query layer here
is intentionally kept thin (raw SQL via `better-sqlite3`) specifically so
that migration wouldn't require restructuring the API or validation logic.
