const express = require("express");
const cors = require("cors");
const MeowScriptInterpreter = require("./interpreter");

const app = express();

const allowedOrigins = [
  "https://meowscripts.vercel.app",
  "https://meowscript.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
  })
);

app.use(express.json({ limit: "10kb" }));

const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 15;

function rateLimit(req, res, next) {
  const ip = req.headers["x-forwarded-for"] || req.connection.remoteAddress || "unknown";
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(ip, { windowStart: now, count: 1 });
    return next();
  }

  entry.count++;
  if (entry.count > RATE_LIMIT_MAX) {
    return res.status(429).json({
      error: "🐱 Slow down! Too many requests. Try again in a minute.",
    });
  }

  return next();
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap.entries()) {
    if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS * 2) {
      rateLimitMap.delete(ip);
    }
  }
}, RATE_LIMIT_WINDOW_MS);

app.get("/", (req, res) => {
  res.json({
    name: "MeowScript API",
    status: "running",
    endpoints: { "POST /run": "Execute MeowScript code" },
  });
});

app.post("/run", rateLimit, async (req, res) => {
  try {
    const { code } = req.body;

    if (!code || typeof code !== "string") {
      return res.status(400).json({ error: "Missing or invalid 'code' field." });
    }

    if (code.length > 5000) {
      return res.status(400).json({
        error: "Code too long. Maximum 5000 characters allowed.",
      });
    }

    const interpreter = new MeowScriptInterpreter();

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Execution timed out (5 seconds)")), 6000)
    );

    const executionPromise = interpreter.execute(code);
    const output = await Promise.race([executionPromise, timeoutPromise]);

    res.json({ output });
  } catch (error) {
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

app.use((err, req, res, next) => {
  res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`MeowScript server running on port ${PORT}!`));
