/* No packages needed: node server.js, then open http://localhost:3000 */
const http = require("http"), fs = require("fs"), path = require("path");
try { for (const l of fs.readFileSync(path.join(__dirname, ".env"), "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } } catch {}
const PUB = path.join(__dirname, "public"), PORT = process.env.PORT || 3000;
const API = { health: require("./api/health.js"), grade: require("./api/grade.js"), ideas: require("./api/ideas.js"), variant: require("./api/variant.js") };
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".pdf": "application/pdf", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.statusCode = 400; return res.end(); }
  const m = p.match(/^\/api\/([a-z]+)\/?$/);
  if (m) return Object.hasOwn(API, m[1]) ? API[m[1]](req, res) : ((res.statusCode = 404), res.end("{}"));
  const file = path.normalize(path.join(PUB, p === "/" ? "index.html" : p));
  if (!file.startsWith(PUB + path.sep)) { res.statusCode = 404; return res.end(); }
  fs.readFile(file, (e, d) => { if (e) { res.statusCode = 404; return res.end("Not found"); } res.setHeader("Content-Type", TYPE[path.extname(file)] || "application/octet-stream"); res.setHeader("X-Content-Type-Options", "nosniff"); res.end(d); });
}).listen(PORT, "0.0.0.0", () => console.log(`Recall Loop is running on http://localhost:${PORT} (${process.env.GEMINI_API_KEY ? "Gemini connected" : "no Gemini key: built-in checker"})`));
