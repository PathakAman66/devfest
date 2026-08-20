const rateLimit = require("express-rate-limit");

/**
 * Submission endpoint: the one that matters most under load (thousands of
 * attendees submitting feedback right after a session ends). Kept fairly
 * tight per-IP since a single attendee should only submit a handful of times.
 */
const submitLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20,                  // 20 submissions per IP per window — generous for real use, blocks scripted abuse
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many submissions from this device. Please try again in a few minutes." },
});

/**
 * Read endpoints (stats/listing) — looser, but still capped to prevent scraping/DoS.
 */
const readLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { submitLimiter, readLimiter };
