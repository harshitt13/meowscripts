const express = require("express");
const cors = require("cors");
const MeowScriptInterpreter = require("./interpreter");
const rateLimit = require("./rate-limit");

const app = express();
const parseProgram = express.json({ limit: "10kb", inflate: false });
const MAX_ACTIVE_RUNS = 16;
let activeRuns = 0;

app.use(cors());

app.get("/", (req, res) => {
  res.json({
    name: "MeowScript API",
    status: "running",
    endpoints: { "POST /run": "Execute MeowScript code" },
  });
});

app.post("/run", rateLimit, parseProgram, async (req, res) => {
  const { code } = req.body ?? {};
  if (typeof code !== "string" || !code.trim()) {
    return res.status(400).json({ error: "Missing or invalid 'code' field." });
  }
  if (code.length > 5000) {
    return res.status(400).json({ error: "Code too long. Maximum 5000 characters allowed." });
  }
  if (activeRuns >= MAX_ACTIVE_RUNS) {
    return res.status(503).json({ error: "The interpreter is busy. Try again shortly." });
  }

  activeRuns++;
  try {
    const interpreter = new MeowScriptInterpreter();
    res.json({ output: await interpreter.execute(code) });
  } catch (error) {
    if (error instanceof MeowScriptInterpreter.ExecutionLimitError) {
      return res.status(422).json({ error: error.message });
    }
    return res.status(500).json({ error: "Internal server error" });
  } finally {
    activeRuns--;
  }
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  switch (error.type) {
    case "entity.parse.failed":
      return res.status(400).json({ error: "Invalid JSON request body." });
    case "entity.too.large":
      return res.status(413).json({ error: "Request body too large." });
    case "encoding.unsupported":
    case "charset.unsupported":
      return res.status(415).json({ error: "Unsupported request encoding." });
    default:
      return res.status(500).json({ error: "Internal server error" });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`MeowScript server running on port ${PORT}!`));
