// GET /:code  (rewritten to /api/redirect?code=:code by vercel.json)
// Looks the code up in Redis and 302-redirects to the destination URL.

const { Redis } = require("@upstash/redis");

const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});

module.exports = async (req, res) => {
  const code = String((req.query && req.query.code) || "").trim();

  if (code) {
    try {
      const target = await redis.get("u:" + code);
      if (target) {
        redis.incr("c:" + code).catch(function () {}); // count clicks, best-effort
        res.setHeader("Location", target);
        res.status(302).end();
        return;
      }
    } catch (e) {
      // fall through to 404
    }
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(404).send(
    '<!doctype html><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<title>Link not found</title>" +
      '<div style="font-family:system-ui,Segoe UI,Roboto,sans-serif;text-align:center;padding:64px 20px;color:#12233c">' +
      '<h1 style="color:#0b2447;margin:0 0 8px">404 — link not found</h1>' +
      "<p style=\"color:#5b6b80\">This short link doesn’t exist or was mistyped.</p>" +
      '<a href="/" style="color:#1d6fe0;font-weight:700;text-decoration:none">← Create a new short link</a>' +
      "</div>"
  );
};
