// POST /api/shorten  { url, alias? }  ->  { code, shortUrl, target }
// Creates a short code and stores  code -> destination URL  in Upstash Redis.

const { Redis } = require("@upstash/redis");
const crypto = require("crypto");

const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

const ALPHABET =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function makeCode(len) {
  const bytes = crypto.randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

function normalizeUrl(raw) {
  let v = String(raw || "").trim();
  if (!v) return null;
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  try {
    const u = new URL(v);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.href;
  } catch (e) {
    return null;
  }
}

// Reserved words that must never become short codes (they are real paths).
const RESERVED = new Set(["api", "favicon.svg", "index.html", "style.css", "script.js", "robots.txt"]);

const ALIAS_RE = /^[a-zA-Z0-9_-]{3,32}$/;

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    let body = req.body;
    if (typeof body === "string") body = JSON.parse(body || "{}");
    body = body || {};

    const target = normalizeUrl(body.url);
    if (!target) {
      res.status(400).json({ error: "Please enter a valid http(s) URL." });
      return;
    }

    let code = String(body.alias || "").trim();

    if (code) {
      // Custom alias path. Uses an atomic "set only if it doesn't exist" (NX)
      // so two users can never claim the same alias at the same instant.
      if (!ALIAS_RE.test(code) || RESERVED.has(code.toLowerCase())) {
        res.status(400).json({
          error: "Alias must be 3-32 letters, numbers, - or _ (and not reserved).",
        });
        return;
      }
      const ok = await redis.set("u:" + code, target, { nx: true });
      if (!ok) {
        res.status(409).json({ error: "That alias is already taken." });
        return;
      }
    } else {
      // Auto-generate a code, retrying (with NX) until one is unclaimed.
      let ok = null;
      let tries = 0;
      do {
        code = makeCode(6);
        ok = await redis.set("u:" + code, target, { nx: true });
        tries++;
      } while (!ok && tries < 6);

      if (!ok) {
        res.status(500).json({ error: "Could not generate a free code. Please try again." });
        return;
      }
    }

    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const proto = req.headers["x-forwarded-proto"] || "https";
    const shortUrl = proto + "://" + host + "/" + code;

    res.status(200).json({ code, shortUrl, target });
  } catch (e) {
    res.status(500).json({
      error: "Server error - is the Redis database connected? Check your env vars.",
    });
  }
};
