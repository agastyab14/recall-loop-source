/* Shared request handling: size limits, a simple per-visitor rate limit, clear errors. */
const hits = new Map(), LIMIT = 40, WINDOW = 60000;
function limited(req) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0], now = Date.now();
  const h = (hits.get(ip) || []).filter((t) => now - t < WINDOW); h.push(now); hits.set(ip, h);
  if (hits.size > 5000) hits.clear();
  return h.length > LIMIT;
}
async function body(req) {
  if (req.body !== undefined) return typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  let s = ""; for await (const c of req) { s += c; if (s.length > 200000) throw Object.assign(new Error("Too much text"), { status: 413 }); }
  return JSON.parse(s || "{}");
}
const send = (res, status, data) => { res.statusCode = status; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(data)); };
const post = (fn) => async (req, res) => {
  if (req.method !== "POST") return send(res, 405, { error: "Use POST" });
  if (limited(req)) return send(res, 429, { error: "Too many requests. Wait a minute." });
  try { send(res, 200, await fn(await body(req))); }
  catch (e) { const st = e instanceof SyntaxError ? 400 : e.status || 500; if (st === 500) console.error(e); send(res, st, { error: st === 500 ? "Something went wrong" : e.message }); }
};
const need = (ok, msg) => { if (!ok) throw Object.assign(new Error(msg), { status: 400 }); };
const text = (v, max) => String(v ?? "").slice(0, max);
module.exports = { post, send, need, text };
