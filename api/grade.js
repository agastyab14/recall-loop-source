const { post, need, text } = require("./_http.js"), g = require("./_gemini.js");
module.exports = post(async (b) => {
  need(b.question && Array.isArray(b.rubric) && b.rubric.length >= 1 && b.rubric.length <= 4, "A question and 1 to 4 rubric points are needed");
  need(text(b.answer, 1500).trim(), "The answer is empty");
  return g.grade({ question: text(b.question, 800), answer: text(b.answer, 1500), attempt: b.attempt === 2 ? 2 : 1, rubric: b.rubric.map((p) => ({ point: text(p.point, 400), passage: text(p.passage, 1200) })) });
});
