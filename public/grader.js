/* Built-in checker. Used when Gemini is not connected or does not answer.
   It looks for accepted phrases for each rubric point, clause by clause.
   It abstains when an answer touches a point without settling it (same idea as the
   two-pass rule for Gemini: when unsure, do not guess a score). */
(function (root) {
  const SCORE = (met, total) => (met === total ? 1 : met * 2 >= total ? 0.5 : 0);

  function normalise(t) {
    return (" " + t.toLowerCase() + " ")
      .replace(/[\u2018\u2019]/g, "'").replace(/[\u2212\u2013\u2014]/g, "-").replace(/\u00d7/g, "x")
      .replace(/(\d),(?=\d)/g, "$1")
      .replace(/hetero\s?s[ck]eda?s?tic(ity)?/g, "heteroskedastic$1").replace(/heterosc?k?edast/g, "heteroskedast")
      .replace(/homo\s?s[ck]eda?s?tic(ity)?/g, "homoskedastic$1").replace(/homosc?k?edast/g, "homoskedast")
      .replace(/\b(std|stan?dard|standart)\.? ?(err|error|errors|errs|eror|erors)\b\.?/g, "standard errors")
      .replace(/\bs\.?e\.?'?s?\b\.?/g, "standard errors")
      .replace(/\bt ?-? ?(test|stat|statistic|ratio|value)s?\b/g, "t tests").replace(/\bf ?-? ?(test|stat|statistic|value)s?\b/g, "f tests")
      .replace(/\bun-bias/g, "unbias").replace(/unbaised|unbias+e?d/g, "unbiased").replace(/\s+/g, " ").trim();
  }
  const clauses = (t) => t.split(/(?<!\d)[.](?!\d)|[;\n!?]|,? but | however | whereas | although |,? though /).map((x) => x && x.trim()).filter(Boolean);

  /* "The variance does not change" holds the words of a right answer and says the opposite.
     A match counts only if there is no "not" inside it or in the two words before it.
     Patterns that expect a "not" themselves ("not biased") are left alone. */
  const NEG = /\b(not|never|no|nothing|nor|cannot|without|hardly)\b|n't\b|\b(false|untrue|incorrect) (that|to say)\b/;
  const expectsNeg = (r) => /\bnot\b|n't|\bno\b|never|cannot|neither|not\|/.test(r.source.replace(/\(\?<?![^)]*\)/g, "").replace(/\\b/g, " "));
  function matches(r, t) {
    /* shortest match, so a later "not" in the same clause is not pulled in */
    const m = new RegExp(r.source.replace(/\{0,(\d+)\}(?!\?)/g, "{0,$1}?")).exec(t); if (!m) return "none";
    if (expectsNeg(r)) return "yes";
    const before = t.slice(0, m.index), near = before.split(/[,;:]/).pop().split(/\s+/).filter(Boolean).slice(-2).join(" ");
    return NEG.test(near + " " + m[0]) || /\b(false|untrue|incorrect) (that|to say)\b/.test(before) ? "negated" : "yes";
  }

  function point(p, text, parts) {
    const neg = (p.not || []).some((r) => r.test(text));
    let quote = null, negated = false;
    if (!neg) for (const c of parts) { const m = p.any.map((r) => matches(r, c)); if (m.includes("yes")) { quote = c; break; } if (m.includes("negated")) negated = true; }
    if (!neg && !quote && !negated && p.any.some((r) => matches(r, text) === "yes")) quote = text;
    if (quote) return { met: true, quote };
    return { met: false, quote: null, unsure: !neg && (negated || (p.soft || []).some((r) => r.test(text))) };
  }

  /* item.rubric points need `any` patterns. Returns the same shape as POST /api/grade. */
  function grade(item, answer) {
    const text = normalise(answer), parts = clauses(text);
    if (text.replace(/[^a-z0-9]/g, "").length < 2) return { score: 0, points: item.rubric.map(() => ({ met: false, quote: null })), abstained: false, grader: "built-in" };
    const pts = item.rubric.map((p) => point(p, text, parts));
    const met = pts.filter((p) => p.met).length, maybe = met + pts.filter((p) => p.unsure).length;
    const strict = SCORE(met, pts.length), generous = SCORE(maybe, pts.length);
    /* A strict and a generous reading. If they give different scores, do not guess. */
    const abstained = strict !== generous;
    return { score: strict, points: pts, abstained, grader: "built-in", passes: [strict, generous] };
  }
  const canGrade = (item) => item.rubric.every((p) => Array.isArray(p.any));

  /* Longest run of consecutive words two texts share (the weekly check allows at most 5). */
  function sharedRun(a, b) {
    const w = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\s.%-]/gu, " ").replace(/\.(\s|$)/g, " ").split(/\s+/).filter(Boolean);
    const x = w(a), y = w(b); let best = 0, prev = new Array(y.length + 1).fill(0);
    for (let i = 1; i <= x.length; i++) { const cur = new Array(y.length + 1).fill(0); for (let j = 1; j <= y.length; j++) if (x[i - 1] === y[j - 1]) { cur[j] = prev[j - 1] + 1; if (cur[j] > best) best = cur[j]; } prev = cur; }
    return best;
  }

  const api = { grade, canGrade, normalise, sharedRun, SCORE };
  root.RLGrader = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
