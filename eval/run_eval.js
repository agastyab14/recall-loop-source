/* node eval/run_eval.js            built-in checker
   GEMINI_API_KEY=... node eval/run_eval.js --gemini   Gemini, through the same code the server uses
   Prints agreement with the reference marks and Cohen's kappa on the 0 / 0.5 / 1 score. */
const fs = require("fs"), path = require("path");
const C = require("../public/content.js"), G = require("../public/grader.js");
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "answers.json"), "utf8"));
const live = process.argv.includes("--gemini");
const find = (id, type) => { const i = C.ideas.find((x) => x.id === id); const it = i.items.find((x) => x.type === type); return { it, src: C.sources.find((s) => s.id === i.source) }; };

function kappa(pairs) {
  const cats = [0, 0.5, 1], n = pairs.length; if (!n) return NaN;
  const po = pairs.filter(([a, b]) => a === b).length / n;
  const pe = cats.reduce((s, c) => s + (pairs.filter((p) => p[0] === c).length / n) * (pairs.filter((p) => p[1] === c).length / n), 0);
  return pe === 1 ? 1 : (po - pe) / (1 - pe);
}
async function run(name) {
  const pairs = []; let abstain = 0, failed = 0;
  for (const [id, type, ans, ref] of data[name]) {
    const { it, src } = find(id, type), want = G.SCORE(ref.reduce((a, b) => a + b, 0), ref.length);
    let r;
    if (live) {
      try { r = await require("../api/_gemini.js").grade({ question: it.q, rubric: it.rubric.map((p) => ({ point: p.t, passage: src.slides[p.s].text })), answer: ans, attempt: 1 }); }
      catch (e) { failed++; console.log(`  no answer: ${id} (${e.message})`); continue; }
    } else r = G.grade(it, ans);
    if (r.abstained) { abstain++; console.log(`  abstained: ${id} "${ans}" (reference ${want})`); continue; }
    pairs.push([want, r.score]);
    if (r.score !== want) console.log(`  differs:   ${id} "${ans}" reference ${want}, got ${r.score}`);
  }
  const same = pairs.filter(([a, b]) => a === b).length;
  console.log(`${name}: ${same} of ${pairs.length} scored answers agree, kappa ${kappa(pairs).toFixed(2)}, abstained on ${abstain}${failed ? `, ${failed} failed` : ""}\n`);
}
(async () => { console.log(live ? "Gemini" : "Built-in checker"); await run("tuning"); await run("holdout"); console.log("Reference marks are drafts. See the note in eval/answers.json before quoting these numbers."); })();
