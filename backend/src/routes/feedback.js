const express = require("express");
const { v4: uuidv4 } = require("uuid");
const db = require("../db/db");
const { validateSubmission, hashIp } = require("../middleware/validate");
const { upload } = require("../middleware/upload");
const { submitLimiter, readLimiter } = require("../middleware/rateLimit");

const router = express.Router();

/**
 * POST /api/feedback
 * Accepts multipart/form-data so it can handle both structured answers and file uploads
 * in a single request.
 *
 * Expected fields:
 *   - "payload": JSON string of { session_tag?, responses: [{ question_id, type, value }] }
 *     (type is one of rating | nps | text — file responses are separate, see below)
 *   - file fields: any field name starting with "file_" (e.g. "file_screenshot") is treated
 *     as a file response, and the field name minus the "file_" prefix becomes its question_id
 */
router.post("/feedback", submitLimiter, upload.any(), (req, res) => {
  let parsedPayload;
  try {
    parsedPayload = JSON.parse(req.body.payload || "{}");
  } catch {
    return res.status(400).json({ error: "payload field must be valid JSON" });
  }

  const validation = validateSubmission(parsedPayload);
  if (!validation.ok) {
    return res.status(400).json({ error: validation.error });
  }

  const submissionId = uuidv4();
  const ipHash = hashIp(req.ip);
  const userAgent = (req.get("user-agent") || "").slice(0, 300);

  const insertSubmission = db.prepare(
    `INSERT INTO submissions (id, session_tag, ip_hash, user_agent) VALUES (?, ?, ?, ?)`
  );
  const insertResponse = db.prepare(
    `INSERT INTO responses (submission_id, question_id, type, value, original_filename, mime_type, file_size_bytes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const files = Array.isArray(req.files) ? req.files : [];

  const runAll = db.transaction(() => {
    insertSubmission.run(submissionId, validation.cleaned.session_tag, ipHash, userAgent);

    for (const r of validation.cleaned.responses) {
      insertResponse.run(submissionId, r.question_id, r.type, r.value, null, null, null);
    }

    for (const f of files) {
      const questionId = f.fieldname.replace(/^file_/, "") || "attachment";
      insertResponse.run(submissionId, questionId, "file", f.filename, f.originalname, f.mimetype, f.size);
    }
  });

  try {
    runAll();
  } catch (err) {
    console.error("[feedback] insert failed:", err);
    return res.status(500).json({ error: "Failed to save submission" });
  }

  res.status(201).json({ ok: true, submission_id: submissionId });
});

/**
 * GET /api/feedback?limit=50&offset=0
 * Paginated listing for an internal dashboard — never exposes ip_hash/user_agent by default.
 */
router.get("/feedback", readLimiter, (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  const offset = Math.max(parseInt(req.query.offset) || 0, 0);

  const submissions = db
    .prepare(`SELECT id, session_tag, created_at FROM submissions ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(limit, offset);

  const responseStmt = db.prepare(
    `SELECT question_id, type, value, original_filename, mime_type FROM responses WHERE submission_id = ?`
  );

  const result = submissions.map((s) => ({
    ...s,
    responses: responseStmt.all(s.id),
  }));

  const total = db.prepare(`SELECT COUNT(*) as c FROM submissions`).get().c;

  res.json({ total, limit, offset, submissions: result });
});

/**
 * GET /api/feedback/stats
 * Quick aggregate view — average rating, NPS breakdown, submission volume.
 * Useful for a live "how's the event going" dashboard during DevFest itself.
 */
router.get("/feedback/stats", readLimiter, (req, res) => {
  const totalSubmissions = db.prepare(`SELECT COUNT(*) as c FROM submissions`).get().c;

  const avgRating = db
    .prepare(`SELECT AVG(CAST(value AS REAL)) as avg FROM responses WHERE type = 'rating'`)
    .get().avg;

  const npsRows = db.prepare(`SELECT CAST(value AS INTEGER) as score FROM responses WHERE type = 'nps'`).all();
  let promoters = 0, passives = 0, detractors = 0;
  for (const { score } of npsRows) {
    if (score >= 9) promoters++;
    else if (score >= 7) passives++;
    else detractors++;
  }
  const npsTotal = npsRows.length;
  const npsScore = npsTotal > 0 ? Math.round(((promoters - detractors) / npsTotal) * 100) : null;

  const textCount = db.prepare(`SELECT COUNT(*) as c FROM responses WHERE type = 'text'`).get().c;
  const fileCount = db.prepare(`SELECT COUNT(*) as c FROM responses WHERE type = 'file'`).get().c;

  res.json({
    total_submissions: totalSubmissions,
    average_rating: avgRating ? Math.round(avgRating * 100) / 100 : null,
    nps: { score: npsScore, promoters, passives, detractors, responses: npsTotal },
    text_responses: textCount,
    file_uploads: fileCount,
  });
});

module.exports = router;
