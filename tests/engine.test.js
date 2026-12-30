const test = require("node:test"), assert = require("node:assert");
const C = require("../public/content.js"), E = require("../public/engine.js"), G = require("../public/grader.js");
const settings = () => ({ courses: ["eco", "mic", "fin"], exams: Object.fromEntries(Object.values(C.courses).map((c) => [c.id, { mid: c.mid, end: c.end }])) });
const D = E.D, WED = D("2027-02-10"), MON = D("2027-02-15");
function toWed() { const s = E.replay(C, settings(), "2027-02-09"); for (const i of C.ideas.filter((x) => x.source === C.lecture7Id).slice(0, 2)) E.addIdea(s, { ...i, course: "eco" }, D("2027-02-09")); return s; }

test("weekdays in the brief are right", () => {
  for (const [d, w] of [["2027-02-09", "Tue"], ["2027-02-10", "Wed"], ["2027-02-12", "Fri"], ["2027-02-15", "Mon"], ["2027-02-16", "Tue"], ["2027-02-24", "Wed"], ["2027-01-12", "Tue"], ["2027-01-13", "Wed"], ["2027-01-14", "Thu"], ["2027-02-04", "Thu"]]) assert.ok(E.fmt(D(d)).startsWith(w), d);
});
test("replayed weeks never go over five a day or run on a Sunday", () => {
  const s = E.replay(C, settings(), "2027-02-09"), per = {}; for (const a of s.attempts) per[a.day] = (per[a.day] || 0) + 1;
  for (const [d, n] of Object.entries(per)) { assert.ok(n <= 5); assert.notEqual(E.dow(+d), 0); }
});
test("weekly budget is six across courses", () => { const s = E.newState(settings()); assert.equal(E.weeklyBudget(s), 2); s.settings.courses = ["eco", "fin"]; assert.equal(E.weeklyBudget(s), 3);
  const per = {}; for (const i of C.ideas) { const src = C.sources.find((x) => x.id === i.source); if (src.id === C.lecture7Id) continue; const k = E.monday(D(src.added)); per[k] = (per[k] || 0) + 1; per[k + src.course] = (per[k + src.course] || 0) + 1; assert.ok(per[k] <= 6 && per[k + src.course] <= 2, src.id); } });
test("Wednesday matches the brief: 2 Econometrics, 2 Micro, 1 Finance; kept 6, slipping 2, new 2", () => {
  const s = toWed(), q = E.buildQueue(s, WED), n = {}; for (const e of q) { const c = s.ideas[e.idea].course; n[c] = (n[c] || 0) + 1; }
  assert.deepEqual(n, { eco: 2, mic: 2, fin: 1 }); assert.equal(q[0].idea, "e9"); assert.deepEqual(E.counts(s, "eco", WED), { kept: 6, slipping: 2, new: 2 }); assert.equal(E.nextExam(s, "eco", WED) - WED, 14);
});
test("a half-right first review comes back Fri 12 Feb, then Tue 16 Feb", () => { const s = toWed(), r = E.answer(s, E.buildQueue(s, WED)[0], 0.5, WED); assert.deepEqual(r.next.map(E.fmt), ["Fri 12 Feb", "Tue 16 Feb"]); });
test("a full first review goes straight to Tue 16 Feb, then Tue 2 Mar", () => { const s = toWed(), r = E.answer(s, E.buildQueue(s, WED)[0], 1, WED); assert.deepEqual(r.next.map(E.fmt), ["Tue 16 Feb"]); const r2 = E.answer(s, { idea: "e9", kind: "r2" }, 1, D("2027-02-16")); assert.deepEqual(r2.next.map(E.fmt), ["Tue 2 Mar"]); });
test("a miss repeats once only", () => { const s = toWed(); E.answer(s, { idea: "e9", kind: "r1" }, 0, WED); const r = E.answer(s, { idea: "e9", kind: "requeue" }, 0, WED + 2); assert.deepEqual(r.next.map(E.fmt), ["Tue 16 Feb"]); });
test("Monday: check first with the three ideas in the brief, then the two slipping Econometrics ideas", () => {
  const s = toWed(); for (let d = WED; d < MON; d++) if (E.dow(d)) E.runDay(s, d, () => 1);
  const q = E.buildQueue(s, MON); assert.deepEqual(q.map((e) => e.idea + "/" + e.kind), ["f3/check", "m3/check", "e3/check", "e2/exam", "e4/exam"]);
  assert.equal(E.fmt(s.ideas.e3.lastDay), "Thu 4 Feb"); assert.ok(E.inExamWindow(s, "eco", MON));
  E.runDay(s, MON, () => 1); const m = E.memory(s, MON); assert.equal(m.points, 7); assert.equal(m.n, 9); assert.ok(m.counts);
});
test("the check only uses eligible ideas and never repeats one within 28 days", () => {
  const s = toWed(), seen = {}; for (const a of s.attempts.filter((x) => x.kind === "check")) { const i = s.ideas[a.idea]; assert.ok(a.day - i.added >= 21); assert.ok(!seen[a.idea]); seen[a.idea] = 1; }
});
test("late questions keep their order and the day stays at five", () => { const s = toWed(); const q = E.buildQueue(s, WED + 2); assert.equal(q.length, 5); assert.ok(q.every((e) => e.due <= WED + 1)); });
test("new ideas pause in the last 10 days before that course's exam only", () => { const s = toWed(); assert.ok(E.canAdd(s, "eco", D("2027-02-13"))); assert.ok(!E.canAdd(s, "eco", D("2027-02-14"))); assert.ok(!E.canAdd(s, "eco", D("2027-02-23"))); assert.ok(E.canAdd(s, "eco", D("2027-02-24"))); assert.ok(E.canAdd(s, "fin", MON)); });
test("400 random students over a whole semester never break the rules", () => {
  let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, S0 = D("2027-01-04");
  for (let k = 0; k < 400; k++) {
    const s = E.newState(settings()); if (rnd() < 0.3) s.settings.courses = s.settings.courses.slice(0, 2); const p = rnd(), skip = rnd() * 0.5; let n = 0;
    for (let day = S0; day <= D("2027-05-02"); day++) {
      if (E.dow(day) !== 0 && rnd() > skip) {
        const q = E.buildQueue(s, day), ids = q.map((e) => e.idea); assert.ok(q.length <= 5); assert.equal(new Set(ids).size, ids.length);
        q.forEach((e, i) => { if (e.kind === "check") { const x = s.ideas[e.idea]; assert.ok(i < 3 && day - x.added >= 21 && day - x.lastDay >= 7 && (x.lastCheck === null || day - x.lastCheck >= 28)); } });
        E.runDay(s, day, () => (rnd() < p ? 1 : rnd() < 0.5 ? 0.5 : 0));
      }
      if (E.dow(day) === 1) for (const c of s.settings.courses) if (E.canAdd(s, c, day)) for (let j = 0; j < E.weeklyBudget(s); j++) E.addIdea(s, { id: "i" + n++, course: c, source: "s" + n, rank: j + 1 }, day);
      const m = E.memory(s, day); assert.ok(m.n <= 12 && (m.dra === null || (m.dra >= 0 && m.dra <= 1)));
      for (const c of s.settings.courses) { const x = E.counts(s, c, day); assert.equal(x.kept + x.slipping + x.new, Object.values(s.ideas).filter((i) => i.course === c).length); }
    }
  }
});
test("deleting a source removes its ideas", () => { const s = toWed(); E.removeSource(s, C.lecture7Id); assert.ok(!s.ideas.e9 && !s.ideas.e10); assert.equal(E.buildQueue(s, WED).length, 3); });

test("every rubric has 2 to 4 points and cites a slide that exists", () => { for (const i of C.ideas) { const src = C.sources.find((x) => x.id === i.source); for (const it of i.items) { assert.ok(it.rubric.length >= 2 && it.rubric.length <= 4, i.id); for (const p of it.rubric) assert.ok(src.slides[p.s], `${i.id} slide ${p.s}`); } } });
test("numeric answers are right", () => { const { calc } = require("../api/_gemini.js"); let n = 0; for (const i of C.ideas) for (const it of i.items) if (it.numeric) { n++; assert.ok(Math.abs(calc(it.numeric.expr) - it.numeric.value) < 0.01, i.id); } assert.ok(n >= 7); });
test("hints do not give the point away", () => { for (const i of C.ideas) for (const it of i.items) for (const p of it.rubric) for (const h of [p.ask, p.step]) if (h) assert.ok(G.sharedRun(h, p.t) <= 5, `${i.id}: ${h}`); });
test("check questions share at most 5 words in a row with practised ones and slides", () => { for (const i of C.ideas) for (const it of i.items) if (it.type === "check") { const src = C.sources.find((x) => x.id === i.source); for (const t of [...i.items.filter((x) => x !== it).map((x) => x.q), ...Object.values(src.slides).map((x) => x.text)]) assert.ok(G.sharedRun(it.q, t) <= 5, i.id); } });
test("built-in checker: model answers get full marks, half answers get half", () => { for (const i of C.ideas) for (const it of i.items) { assert.equal(G.grade(it, it.full).score, 1, i.id + " full"); assert.equal(G.grade(it, it.part).score, 0.5, i.id + " part"); assert.equal(G.grade(it, "I am not sure about this").score, 0, i.id + " none"); } });
