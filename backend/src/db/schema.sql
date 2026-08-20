-- DevFest Feedback Engine — schema
-- Supports a dynamic set of question types per submission (rating, nps, text, file)
-- without needing a rigid fixed-column table per question.

CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,             -- UUID
  session_tag TEXT,                -- optional client-provided tag (e.g. "track-1-talk-3")
  ip_hash TEXT NOT NULL,           -- hashed IP, used for basic abuse/duplicate detection (not raw IP, for privacy)
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per answer within a submission. "type" determines how "value" is interpreted.
-- rating -> value is "1".."5"
-- nps    -> value is "0".."10"
-- text   -> value is sanitized free text
-- file   -> value is the stored filename; original name + mime kept separately
CREATE TABLE IF NOT EXISTS responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,       -- client-defined identifier, e.g. "overall_rating", "nps_score"
  type TEXT NOT NULL CHECK (type IN ('rating','nps','text','file')),
  value TEXT NOT NULL,
  original_filename TEXT,          -- only set when type = 'file'
  mime_type TEXT,                  -- only set when type = 'file'
  file_size_bytes INTEGER          -- only set when type = 'file'
);

CREATE INDEX IF NOT EXISTS idx_responses_submission ON responses(submission_id);
CREATE INDEX IF NOT EXISTS idx_responses_question ON responses(question_id);
CREATE INDEX IF NOT EXISTS idx_submissions_created ON submissions(created_at);
