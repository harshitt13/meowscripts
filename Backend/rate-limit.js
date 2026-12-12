const { isIP } = require("node:net");

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 15;
const MAX_LOCAL_CLIENTS = 10000;
const onVercel = process.env.VERCEL === "1";
const requiresSharedStore = onVercel || process.env.NODE_ENV === "production";
const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const environment = process.env.VERCEL_ENV || process.env.NODE_ENV || "development";
const localClients = new Map();

const increment = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
return count
`;

function countLocalRequests(ip) {
  const now = Date.now();
  let entry = localClients.get(ip);
  if (!entry || entry.expires <= now) {
    if (localClients.size >= MAX_LOCAL_CLIENTS) {
      for (const [key, client] of localClients) {
        if (client.expires <= now) localClients.delete(key);
      }
      if (localClients.size >= MAX_LOCAL_CLIENTS) return MAX_REQUESTS + 1;
    }
    entry = { count: 0, expires: now + WINDOW_SECONDS * 1000 };
    localClients.set(ip, entry);
  }
  return ++entry.count;
}

async function countSharedRequests(ip) {
  if (!redisUrl || !redisToken) throw new Error("Shared rate limiter is not configured.");

  const url = new URL(redisUrl);
  if (url.protocol !== "https:") throw new Error("Shared rate limiter requires HTTPS.");

  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
    body: JSON.stringify(["EVAL", increment, 1, `meowscript:${environment}:run:${ip}`, WINDOW_SECONDS]),
    signal: AbortSignal.timeout(2000),
    redirect: "error",
  });
  if (!response.ok) throw new Error("Shared rate limiter request failed.");
  const { result } = await response.json();
  if (!Number.isSafeInteger(result) || result < 1) throw new Error("Invalid rate limiter response.");
  return result;
}

async function rateLimit(req, res, next) {
  // Only Vercel ingress supplies this header. Direct connections use their socket address.
  const ip = onVercel ? req.get("x-vercel-forwarded-for") : req.socket.remoteAddress;
  if (!ip || !isIP(ip)) {
    return res.status(503).json({ error: "Client address unavailable." });
  }

  let count;
  try {
    count = requiresSharedStore || redisUrl || redisToken
      ? await countSharedRequests(ip)
      : countLocalRequests(ip);
  } catch {
    return res.status(503).json({ error: "Rate limiter unavailable. Try again later." });
  }

  if (count > MAX_REQUESTS) {
    res.set("Retry-After", String(WINDOW_SECONDS));
    return res.status(429).json({ error: "Too many requests. Try again in a minute." });
  }
  next();
}

module.exports = rateLimit;
