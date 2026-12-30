/* npm run check:gemini
   Tries your Gemini key on marking, key ideas and new wording, through the same code the server uses.
   About 7 calls. Reads GEMINI_API_KEY from .env or the environment and never prints it. */
const fs = require("fs"), path = require("path");
try { for (const l of fs.readFileSync(path.join(__dirname, "..", ".env"), "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } } catch {}
const C = require("../public/content.js"), g = require("../api/_gemini.js");
const lec = C.sources.find((s) => s.id === C.lecture7Id), it = C.ideas.find((i) => i.id === "e9").items[0];
const mark = (answer) => g.grade({ question: it.q, answer, rubric: it.rubric.map((p) => ({ point: p.t, passage: lec.slides[p.s].text })) });
let bad = 0;
async function step(name, fn) { const t = Date.now(); try { const [ok, note] = await fn(); if (!ok) bad++; console.log(`${ok ? "ok   " : "CHECK"} ${name}: ${note} (${((Date.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { bad++; console.log(`FAIL  ${name}: ${e.message}`); } }
const score = (want) => (r) => [!r.abstained && r.score === want, r.abstained ? "the two passes disagreed" : `score ${r.score}, expected ${want}. Hint: ${r.hint || "none"}`];
(async () => {
  if (!g.hasKey()) { console.log("No GEMINI_API_KEY found. Copy .env.example to .env and add your key."); process.exit(1); }
  console.log("Model:", g.MODEL());
  await step("half-right answer", async () => score(0.5)(await mark("Still unbiased, just less efficient.")));
  await step("wrong claim about standard errors", async () => score(0.5)(await mark("OLS is unbiased, standard errors are not affected")));
  await step("key ideas", async () => { const r = await g.ideas({ title: lec.title, passages: Object.entries(lec.slides).map(([id, s]) => ({ id, title: s.title || "", text: s.text })) }); return [r.ideas.length > 0, `${r.ideas.length} ideas, ${r.supported} of ${r.checked} points supported`]; });
  await step("new wording", async () => { const r = await g.variant({ question: it.q, rubric: it.rubric.map((p) => p.t) }); return [r.ok, r.question]; });
  console.log(bad ? `\n${bad} to look at.` : "\nGemini works with this key."); process.exitCode = bad ? 1 : 0;
})();
