const sanitizeHtml = require("sanitize-html");
const crypto = require("crypto");

const ALLOWED_TYPES = ["rating", "nps", "text", "file"];
const MAX_TEXT_LENGTH = 4000;
const MAX_RESPONSES_PER_SUBMISSION = 30;

/**
 * Strips any HTML/script content from free-text answers. Feedback forms are
 * a classic stored-XSS vector if an admin dashboard later renders raw text.
 */
function sanitizeText(value) {
  const clean = sanitizeHtml(String(value), { allowedTags: [], allowedAttributes: {} }).trim();
  return clean.slice(0, MAX_TEXT_LENGTH);
}

/**
 * Validates one response object from the client payload.
 * Returns { ok: true, cleaned } or { ok: false, error }.
 */
function validateResponse(r) {
  if (!r || typeof r !== "object") return { ok: false, error: "Each response must be an object" };
  const { question_id, type, value } = r;

  if (!question_id || typeof question_id !== "string" || question_id.length > 100) {
    return { ok: false, error: "question_id is required and must be a short string" };
  }
  if (!ALLOWED_TYPES.includes(type)) {
    return { ok: false, error: `type must be one of: ${ALLOWED_TYPES.join(", ")}` };
  }

  if (type === "rating") {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      return { ok: false, error: "rating value must be an integer between 1 and 5" };
    }
    return { ok: true, cleaned: { question_id, type, value: String(n) } };
  }

  if (type === "nps") {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0 || n > 10) {
      return { ok: false, error: "nps value must be an integer between 0 and 10" };
    }
    return { ok: true, cleaned: { question_id, type, value: String(n) } };
  }

  if (type === "text") {
    if (typeof value !== "string" || value.trim().length === 0) {
      return { ok: false, error: "text value must be a non-empty string" };
    }
    return { ok: true, cleaned: { question_id, type, value: sanitizeText(value) } };
  }

  // 'file' type responses are handled separately via multer (see routes/feedback.js)
  return { ok: false, error: "file responses must be submitted as multipart file fields, not in the JSON body" };
}

/**
 * Validates the full incoming payload shape before touching the DB.
 */
function validateSubmission(body) {
  if (!body || typeof body !== "object") return { ok: false, error: "Request body must be a JSON object" };

  const { responses, session_tag } = body;

  if (!Array.isArray(responses) || responses.length === 0) {
    return { ok: false, error: "responses must be a non-empty array" };
  }
  if (responses.length > MAX_RESPONSES_PER_SUBMISSION) {
    return { ok: false, error: `A submission cannot contain more than ${MAX_RESPONSES_PER_SUBMISSION} responses` };
  }
  if (session_tag && (typeof session_tag !== "string" || session_tag.length > 100)) {
    return { ok: false, error: "session_tag must be a short string" };
  }

  const cleaned = [];
  for (const r of responses) {
    const result = validateResponse(r);
    if (!result.ok) return result;
    cleaned.push(result.cleaned);
  }

  return { ok: true, cleaned: { session_tag: session_tag ? sanitizeText(session_tag) : null, responses: cleaned } };
}

/**
 * We never store raw IPs (privacy) — only a salted hash, enough to rate-limit
 * and detect abuse patterns without keeping identifying data.
 */
function hashIp(ip) {
  const salt = process.env.IP_HASH_SALT || "devfest-noida-2026";
  return crypto.createHash("sha256").update(salt + ip).digest("hex").slice(0, 32);
}

module.exports = { validateSubmission, hashIp, sanitizeText };
