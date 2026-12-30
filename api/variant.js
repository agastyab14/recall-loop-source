const { post, need, text } = require("./_http.js"), g = require("./_gemini.js");
module.exports = post(async (b) => {
  need(b.question && Array.isArray(b.rubric), "A question and its rubric are needed");
  const list = (a, m) => (a || []).slice(0, 8).map((t) => text(t, m));
  return g.variant({ question: text(b.question, 800), rubric: list(b.rubric, 400), passages: list(b.passages, 1200), practised: list(b.practised, 800) });
});
