require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const multer = require("multer");

const feedbackRoutes = require("./routes/feedback");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || "*" }));
app.use(express.json({ limit: "200kb" })); // small limit — this endpoint takes short answers, not payloads

app.get("/health", (req, res) => res.json({ ok: true, time: new Date().toISOString() }));

app.use("/api", feedbackRoutes);

// Centralized error handler — catches multer errors (bad file type, too large)
// and anything else, so the client always gets clean JSON instead of an HTML stack trace.
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err && err.message && err.message.startsWith("File type not allowed")) {
    return res.status(400).json({ error: err.message });
  }
  console.error("[unhandled]", err);
  res.status(500).json({ error: "Something went wrong processing your request" });
});

app.listen(PORT, () => {
  console.log(`\nDevFest Feedback Engine running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Submit feedback: POST http://localhost:${PORT}/api/feedback`);
  console.log(`View stats: GET http://localhost:${PORT}/api/feedback/stats\n`);
});
