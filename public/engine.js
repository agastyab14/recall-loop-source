/* Recall Loop scheduler. Pure functions over a plain JSON state, so the same code
   runs in the browser, in the tests and in the five-week history replay.
   Rules follow sections 7.4 and 8.4 of the solution brief. */
(function (root) {
  const CAP = 5, CHECK_SIZE = 3, GAP2 = 6, GAP3 = 14, REQUEUE = 2;
  const CHECK_MIN_AGE = 21, CHECK_MIN_GAP = 7, CHECK_REPEAT = 28;
  const EXAM_WINDOW = 10, OVERDUE_SLIP = 7, WEEKLY_IDEAS = 6, MAX_COURSES = 3;

  /* ---- dates: whole days since 1970-01-01, no time zones ---- */
  const D = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const dow = (n) => new Date(n * 864e5).getUTCDay();              /* 0 = Sunday */
  const monday = (n) => n - ((dow(n) + 6) % 7);
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmt = (n) => { const t = new Date(n * 864e5); return `${DAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`; };
  const fmtShort = (n) => { const t = new Date(n * 864e5); return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`; };

  function newState(settings) {
    return { settings, ideas: {}, attempts: [], checks: [], sessions: {}, flags: [], removedItems: [] };
  }
  const weeklyBudget = (s) => { const n = s.settings.courses.length || 1; return Math.floor(WEEKLY_IDEAS / n); };

  function addIdea(s, idea, day) {
    s.ideas[idea.id] = { id: idea.id, course: idea.course, source: idea.source, rank: idea.rank, added: day,
      state: "new", due: day + 1, requeue: null, last: null, lastDay: null, lastCheck: null, examDone: [], usedItems: [], log: [] };
  }
  /* Last 10 days before an exam: no new ideas in that course, only what is already kept (deck slide 4). */
  const canAdd = (s, course, day) => !inExamWindow(s, course, day);
  function removeSource(s, sourceId) {
    for (const id of Object.keys(s.ideas)) if (s.ideas[id].source === sourceId) delete s.ideas[id];
  }

  function nextExam(s, course, day) {
    const c = s.settings.exams[course] || {};
    return [c.mid, c.end].filter(Boolean).map(D).filter((e) => e >= day).sort((a, b) => a - b)[0] ?? null;
  }
  const inExamWindow = (s, course, day) => { const e = nextExam(s, course, day); return e !== null && e - day <= EXAM_WINDOW && e > day; };

  function status(i, day) {
    if (i.state === "new" || i.state === "review2") return "new";
    const due = i.requeue ?? i.due;
    if (i.last !== null && i.last < 1) return "slipping";
    if (due !== null && day - due > OVERDUE_SLIP) return "slipping";
    return "kept";
  }
  function counts(s, course, day) {
    const out = { kept: 0, slipping: 0, new: 0 };
    for (const i of Object.values(s.ideas)) if (i.course === course) out[status(i, day)]++;
    return out;
  }

  /* An idea qualifies when it is 21+ days old, was last practised at least 7 days ago
     and has not been checked in the last 28 days. */
  function checkEligible(s, day) {
    return Object.values(s.ideas).filter((i) => i.added <= day - CHECK_MIN_AGE && i.lastDay !== null &&
      day - i.lastDay >= CHECK_MIN_GAP && (i.lastCheck === null || day - i.lastCheck >= CHECK_REPEAT));
  }
  function pickCheck(s, day) {
    const pool = checkEligible(s, day).sort((a, b) => a.added - b.added || a.rank - b.rank);
    const out = [], seen = new Set();
    for (const i of pool) if (out.length < CHECK_SIZE && !seen.has(i.course)) { out.push(i); seen.add(i.course); }
    for (const i of pool) if (out.length < CHECK_SIZE && !out.includes(i)) out.push(i);
    return out;
  }
  /* The check belongs to the week's first session only. */
  const checkDoneThisWeek = (s, day) => s.checks.some((c) => monday(c.day) === monday(day)) ||
    Object.keys(s.sessions).some((d) => +d < day && monday(+d) === monday(day));

  /* Today's queue: weekly check first, then overdue, then by exam, then the pre-exam pass. */
  function buildQueue(s, day) {
    const q = [], used = new Set();
    if (!checkDoneThisWeek(s, day)) for (const i of pickCheck(s, day)) { q.push({ idea: i.id, kind: "check" }); used.add(i.id); }
    const examOf = (i) => nextExam(s, i.course, day) ?? 1e9;
    const due = Object.values(s.ideas).filter((i) => !used.has(i.id) && (i.requeue ?? i.due) !== null && (i.requeue ?? i.due) <= day)
      .map((i) => ({ i, d: i.requeue ?? i.due, kind: i.requeue !== null ? "requeue" : i.state === "new" ? "r1" : i.state === "review2" ? "r2" : "r3" }));
    due.sort((a, b) => (a.d < day ? 0 : 1) - (b.d < day ? 0 : 1) || (a.d < day && b.d < day ? a.d - b.d : 0) ||
      examOf(a.i) - examOf(b.i) || a.i.course.localeCompare(b.i.course) || a.d - b.d || a.i.added - b.i.added || a.i.rank - b.i.rank);
    for (const x of due) if (q.length < CAP) { q.push({ idea: x.i.id, kind: x.kind, due: x.d }); used.add(x.i.id); }
    if (q.length < CAP) {
      const pass = Object.values(s.ideas).filter((i) => !used.has(i.id) && i.state === "resting" && i.requeue === null &&
        inExamWindow(s, i.course, day) && !i.examDone.includes(nextExam(s, i.course, day)));
      pass.sort((a, b) => examOf(a) - examOf(b) || (status(a, day) === "slipping" ? 0 : 1) - (status(b, day) === "slipping" ? 0 : 1) || a.lastDay - b.lastDay || a.added - b.added || a.rank - b.rank);
      for (const i of pass) if (q.length < CAP) { q.push({ idea: i.id, kind: "exam" }); used.add(i.id); }
    }
    return q;
  }

  /* Apply the FIRST-attempt score of one question. Returns what happens next. */
  function answer(s, entry, score, day, extra) {
    const i = s.ideas[entry.idea];
    if (!i) return { next: [] };
    const was = i.state;
    i.log.push({ day, kind: entry.kind, score });
    s.attempts.push(Object.assign({ idea: i.id, course: i.course, day, kind: entry.kind, score }, extra || {}));
    i.last = score;
    if (entry.kind === "check") { i.lastCheck = day; return { next: upcoming(i), was, state: i.state }; }
    i.lastDay = day;
    if (entry.kind === "requeue") i.requeue = null;
    else {
      if (entry.kind === "r1") { i.state = "review2"; i.due = day + GAP2; }
      else if (entry.kind === "r2") { i.state = "review3"; i.due = day + GAP3; }
      else if (entry.kind === "r3") { i.state = "resting"; i.due = null; }
      else if (entry.kind === "exam") { const e = nextExam(s, i.course, day); if (e !== null) i.examDone.push(e); }
      if (score < 1) i.requeue = day + REQUEUE;
    }
    return { next: upcoming(i), was, state: i.state };
  }
  const upcoming = (i) => [i.requeue, i.due].filter((x) => x !== null).sort((a, b) => a - b);

  function recordCheck(s, day, scores) { s.checks.push({ day, scores }); }

  /* Four-week window ending in the week of `day` (section 9.1). */
  function memory(s, day) {
    const from = monday(day) - 21, items = [];
    for (const c of s.checks) if (c.day >= from && c.day <= day) for (const x of c.scores) if (x !== null) items.push(x);
    const pts = items.reduce((a, b) => a + b, 0);
    const active = s.attempts.some((a) => a.kind !== "check" && monday(a.day) === monday(day));
    return { n: items.length, points: pts, dra: items.length ? pts / items.length : null, active, measured: items.length >= 8,
      counts: active && items.length >= 8 && pts / items.length >= 0.6 };
  }

  /* Replays the scripted student day by day through the rules above. */
  function replay(content, settings, untilIso) {
    const s = newState(settings), h = content.history, until = D(untilIso);
    const skipped = new Set(h.skipped.map(D));
    const byDay = {};
    for (const src of content.sources) (byDay[D(src.added)] = byDay[D(src.added)] || []).push(src);
    for (let day = D(h.start); day <= until; day++) {
      if (dow(day) !== 0 && !skipped.has(day)) runDay(s, day, (id, kind) => scripted(h, s, id, kind));
      for (const src of byDay[day] || []) {
        if (src.id === content.lecture7Id || !settings.courses.includes(src.course)) continue;
        for (const idea of content.ideas) if (idea.source === src.id) addIdea(s, Object.assign({ course: src.course }, idea), day);
      }
    }
    return s;
  }
  const KEY = { requeue: null, check: "c", exam: "x" };
  function scripted(h, s, id, kind) {
    const i = s.ideas[id];
    const k = kind === "requeue" ? { review2: "q1", review3: "q2", resting: "q3" }[i.state] : KEY[kind] || kind;
    return (h.scores[id] && h.scores[id][k]) ?? 1;
  }
  function runDay(s, day, scoreFn) {
    const q = buildQueue(s, day), checkScores = [], done = [];
    for (const e of q) { const sc = scoreFn(e.idea, e.kind); answer(s, e, sc, day, { simulated: true }); if (e.kind === "check") checkScores.push(sc); done.push({ ...e, score: sc }); }
    if (checkScores.length) recordCheck(s, day, checkScores);
    if (q.length) s.sessions[day] = q.length;
    return done;
  }

  const api = { CAP, CHECK_SIZE, WEEKLY_IDEAS, MAX_COURSES, EXAM_WINDOW, D, iso, dow, monday, fmt, fmtShort, newState, weeklyBudget, addIdea, canAdd, removeSource,
    nextExam, inExamWindow, status, counts, checkEligible, pickCheck, checkDoneThisWeek, buildQueue, answer, upcoming, recordCheck, memory, replay, runDay, scripted };
  root.RLEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
