const { post, need, text } = require("./_http.js"), g = require("./_gemini.js");
module.exports = post(async (b) => {
  need(Array.isArray(b.passages) && b.passages.length, "Add some lecture text first");
  const passages = b.passages.slice(0, 60).map((p) => ({ id: text(p.id, 8), title: text(p.title, 120), text: text(p.text, 1500) }));
  need(passages.reduce((n, p) => n + p.text.length, 0) >= 200, "That is too short to find key ideas in. Add at least a few paragraphs.");
  return g.ideas({ title: text(b.title, 160) || "Lecture", passages, have: (b.have || []).slice(0, 100).map((t) => text(t, 300)) });
});
