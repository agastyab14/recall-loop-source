/* The server routes against a stand-in for Gemini. No key and no internet needed. */
const test = require("node:test"), assert = require("node:assert"), http = require("node:http");
const seen = []; let mode = "ok", flip = 0;
const mock = http.createServer(async (req, res) => {
  let b = ""; for await (const c of req) b += c; const j = JSON.parse(b), p = j.contents[0].parts[0].text; seen.push({ key: req.headers["x-goog-api-key"], cfg: j.generationConfig, p });
  if (mode === "other" && j.generationConfig.responseMimeType) { res.statusCode = 400; return res.end("{}"); }
  if (mode === "limit") { res.statusCode = 429; return res.end("{}"); }
  let out = {};
  if (p.startsWith("Grade")) out = { points: [{ index: 0, met: true, quote: "still unbiased" }, { index: 1, met: mode === "split" ? !!(flip++ % 2) : mode === "liar", quote: mode === "liar" ? "standard errors are wrong" : mode === "split" ? "just less efficient" : "" }], feedback: "Good start", hint: mode === "leak" ? "The usual standard errors are wrong so think" : "What about the t test?", hint2: "" };
  else if (p.startsWith("For each numbered")) out = { checks: [0, 1, 2, 3, 4, 5].map((n) => ({ point_index: n, verdict: n === 3 ? "not supported" : "supported" })) };
  else if (p.startsWith("You build")) { const item = (x, calc, r) => ({ type: "recall", prompt: x, full: "a", calc: calc || "", calc_result: r || "", rubric: [{ point: "p1", passage_id: "1", ask: "?", step: "." }, { point: "p2", passage_id: "2", ask: "?", step: "." }] }); out = { ideas: [{ rank: 1, text: "Robust errors keep coefficients unchanged", passage_ids: ["1"], items: [item("Q one?"), item("Q two?")] }, { rank: 2, text: "Present value divides future amounts", passage_ids: ["2"], items: [item("Q sum right?", "100/1.1", "90.91"), item("Q sum wrong?", "100/1.1", "95")] }] }; }
  else out = { question: "A shop sees wider errors for bigger bills. Which assumption broke?" };
  res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }));
});
let base; const R = { grade: require("../api/grade.js"), ideas: require("../api/ideas.js"), variant: require("../api/variant.js"), health: require("../api/health.js") };
const app = http.createServer((q, r) => R[q.url.split("/").pop()](q, r));
test.before(async () => { await new Promise((r) => mock.listen(0, r)); await new Promise((r) => app.listen(0, r)); process.env.GEMINI_BASE = `http://127.0.0.1:${mock.address().port}/`; process.env.GEMINI_API_KEY = "test"; base = `http://127.0.0.1:${app.address().port}/api/`; });
test.after(() => { mock.close(); app.close(); });
const post = (p, d) => fetch(base + p, { method: "POST", body: JSON.stringify(d) }).then(async (r) => ({ status: r.status, ...(await r.json()) }));
const g = { question: "Q", rubric: [{ point: "The slope is still unbiased", passage: "x" }, { point: "The usual standard errors are wrong", passage: "y" }], answer: "Still unbiased, just less efficient." };

test("grading works out the score itself, from two passes", async () => { mode = "ok"; const r = await post("grade", g); assert.equal(r.score, 0.5); assert.deepEqual(r.passes, [0.5, 0.5]); assert.equal(r.abstained, false); assert.equal(seen[0].key, "test"); assert.equal(seen[0].cfg.responseMimeType, "application/json"); assert.ok(seen[0].cfg.responseJsonSchema); });
test("a quote that is not in the answer does not count", async () => { mode = "liar"; assert.equal((await post("grade", g)).score, 0.5); });
test("passes that disagree abstain", async () => { mode = "split"; flip = 0; assert.equal((await post("grade", g)).abstained, true); });
test("a hint that gives the point away is dropped", async () => { mode = "leak"; assert.equal((await post("grade", { ...g, rubric: [g.rubric[0], { point: "The usual standard errors are wrong so t tests mislead", passage: "y" }] })).hint, ""); });
test("switches to the other field names once, then remembers them", async () => { mode = "other"; assert.equal((await post("grade", g)).score, 0.5); const n = seen.length; assert.equal((await post("grade", g)).score, 0.5); assert.equal(seen.length - n, 2); });
test("usage limit is reported, not hidden", async () => { mode = "limit"; const r = await post("grade", g); assert.equal(r.status, 429); assert.match(r.error, /limit/); });
test("ideas: unsupported points and wrong sums are thrown out", async () => { mode = "ok"; const text = "word ".repeat(60); const r = await post("ideas", { title: "T", passages: [{ id: "1", text }, { id: "2", text }] }); assert.equal(r.ideas.length, 2); assert.equal(r.ideas[0].items.length, 1); assert.equal(r.ideas[1].items.length, 1); assert.ok(r.dropped.some((d) => /sum/.test(d.why)) && r.dropped.some((d) => /support/.test(d.why))); });
test("variants are checked for shared words", async () => { const r = await post("variant", { question: "Which assumption fails?", rubric: ["x"] }); assert.equal(r.ok, true); });
test("bad requests get a clear answer", async () => { assert.equal((await post("grade", { ...g, answer: " " })).status, 400); assert.equal((await post("ideas", { passages: [{ id: 1, text: "short" }] })).status, 400); assert.equal((await fetch(base + "grade")).status, 405); assert.equal((await fetch(base + "grade", { method: "POST", body: "{" })).status, 400); });
