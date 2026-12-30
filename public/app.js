/* Recall Loop prototype: screens, demo clock and the notes beside the phone.
   Scheduling lives in engine.js, the built-in checker in grader.js, content in content.js. */
(function () {
  const C = window.RLContent, E = window.RLEngine, G = window.RLGrader;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;
  const pts = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  const DAY0 = E.D("2027-01-04"), DAY_ADD = E.D("2027-02-09"), DAY_WED = E.D("2027-02-10"), DAY_MON = E.D("2027-02-15");
  const KEY = "recall-loop-v1";
  let LIVE = { on: false, model: null };

  const fresh = () => ({ v: 1, view: "turnon", tab: "today", day: DAY0, course: "eco",
    settings: { adult: false, reminder: "08:30", courses: ["eco", "mic", "fin"], exams: Object.fromEntries(Object.values(C.courses).map((c) => [c.id, { mid: c.mid, end: c.end }])) },
    eng: null, l7: false, pick: null, custom: null, gen: null, sess: null, variants: {}, pending: [], simNote: "", paused: false });
  let S = fresh(), sheet = null, busy = false, overlay = null, panel = false;

  /* ---------- lookups ---------- */
  const allSources = () => (S.custom ? [...C.sources, S.custom.source] : C.sources);
  const source = (id) => allSources().find((s) => s.id === id);
  const idea = (id) => (S.custom && S.custom.ideas.find((i) => i.id === id)) || C.ideas.find((i) => i.id === id);
  const course = (id) => C.courses[id];
  const budget = () => Math.floor(E.WEEKLY_IDEAS / Math.max(1, S.settings.courses.length));
  const suggestions = () => (S.custom ? S.custom.ideas : C.ideas.filter((i) => i.source === C.lecture7Id));
  const unit = (src) => src.unit || "slide";
  const time = () => { const [h, m] = S.settings.reminder.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };

  function pickItem(i, kind, easier) {
    const e = S.eng.ideas[i.id], gone = new Set(S.eng.removedItems), idx = i.items.map((it, n) => ({ it, n })).filter((x) => !gone.has(i.id + ":" + x.n));
    const learn = idx.filter((x) => x.it.type !== "check"), of = (t) => learn.find((x) => x.it.type === t);
    if (!idx.length) return null;
    if (kind === "check") return idx.find((x) => x.it.type === "check") || learn[0] || null;
    if (!learn.length) return null;
    if (easier && of("recall")) return of("recall");
    if (kind === "requeue") { const last = e.usedItems[e.usedItems.length - 1]; return learn.find((x) => x.n !== last) || learn[0]; }
    if (kind === "r2") return of("application") || learn[0];
    if (kind === "r3") return of("discrimination") || of("application") || learn[0];
    return of("recall") || learn[0];
  }

  /* ---------- saving: this browser only ---------- */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch {} return null; };
  let toastT; const toast = (t) => { const n = $("toast"); n.textContent = t; n.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => n.classList.remove("on"), 3800); };

  /* ---------- demo clock ---------- */
  function go(view, extra) { Object.assign(S, { view }, extra || {}); sheet = null; $("toast").classList.remove("on"); render(true); }
  function startReplay() { S.eng = E.replay(C, S.settings, "2027-02-09"); S.day = DAY_ADD; S.l7 = false; S.pick = null; S.custom = null; S.sess = null; S.pending = []; S.variants = {}; S.simNote = ""; S.paused = false; S.settings.adult = true; }
  function keepIdeas(ids) {
    const src = S.custom ? S.custom.source : source(C.lecture7Id);
    for (const i of suggestions()) if (ids.includes(i.id)) E.addIdea(S.eng, { id: i.id, course: src.course, source: src.id, rank: i.rank }, S.day);
    S.l7 = true;
  }
  /* Plays the scripted student through any session that has not been finished. */
  function playUntil(day) {
    let n = 0, from = null, to = null; const s = S.sess && S.sess.day === S.day ? S.sess : null;
    for (let d = S.day; d < day; d++) {
      if (E.dow(d) === 0) continue;
      const score = (id, kind) => (id === "e9" && kind === "r1" ? 0.5 : 1); let k = 0;
      if (s && s.day === d) { if (!s.finished && !s.skipped) for (const e of s.queue.slice(s.at + (s.cur && s.cur.phase === "done" ? 1 : 0))) if (S.eng.ideas[e.idea]) { E.answer(S.eng, e, score(e.idea, e.kind), d, { simulated: true }); k++; } }
      else k = E.runDay(S.eng, d, score).length;
      if (k) { n += k; from = from ?? d; to = d; }
    }
    S.day = day; return n ? `${plural(n, "answer")} ${from === to ? `on ${E.fmt(from)}` : `from ${E.fmt(from)} to ${E.fmt(to)}`} ${n === 1 ? "was" : "were"} played for you.` : "";
  }
  function jump(step) {
    if (busy) return; S.paused = false; panel = false;
    if (step === "start") { S = fresh(); return go("turnon"); }
    if (!S.settings.courses.includes("eco")) S.settings.courses = ["eco", ...S.settings.courses].slice(0, 3);
    if (step === "add") { startReplay(); return go("notebook", { course: "eco", tab: "books" }); }
    if (step === "wed") { if (!S.eng || S.day > DAY_ADD || !S.l7) { startReplay(); keepIdeas(suggestions().slice(0, budget()).map((i) => i.id)); } S.day = DAY_WED; S.sess = null; return go("lock"); }
    if (step === "mon") {
      if (S.day >= DAY_MON || !S.eng) startReplay();
      if (!S.l7) keepIdeas(suggestions().slice(0, budget()).map((i) => i.id));
      if (S.day < DAY_WED) S.day = DAY_WED;
      S.simNote = playUntil(DAY_MON); S.sess = null;
      go("lock"); warmVariants(); if (S.simNote) toast("Demo: " + S.simNote);
    }
  }
  function nextDay() { let d = S.day + 1; if (E.dow(d) === 0) d++; if (d > DAY_MON) return; S.day = d; S.sess = null; S.simNote = ""; go("lock"); if (d === DAY_MON) warmVariants(); }

  /* ---------- today's session ---------- */
  const queue = () => (S.paused ? [] : E.buildQueue(S.eng, S.day));
  function startSession() {
    if (!S.sess || S.sess.day !== S.day) S.sess = { day: S.day, queue: queue(), at: 0, results: [], checkScores: [], misses: 0, skipped: false, checkShown: false };
    if (S.sess.queue.length) S.eng.sessions[S.day] = S.sess.queue.length;
    const first = S.sess.queue[S.sess.at];
    if (S.sess.cur && first && S.sess.cur.entry.idea === first.idea && S.sess.cur.entry.kind === first.kind) return go("question");
    if (first && first.kind === "check" && S.sess.at === 0 && !S.sess.checkShown) { S.sess.checkShown = true; return go("checkintro"); }
    openQuestion();
  }
  function openQuestion() {
    const q = S.sess, e = q.queue[q.at];
    if (!e) return finishSession();
    const i = idea(e.idea); let it = i && S.eng.ideas[e.idea] && pickItem(i, e.kind, q.easier);
    if (!it) { q.at++; return openQuestion(); }
    q.cur = { entry: e, n: it.n, draft: "", conf: 0, attempt: 1, phase: "ask", first: null, step: false, pasted: false, easier: !!q.easier, t0: Date.now() };
    q.easier = false; go("question");
  }
  const cur = () => S.sess && S.sess.cur;
  const curItem = () => { const c = cur(), it = idea(c.entry.idea).items[c.n], v = S.variants[c.entry.idea]; return c.entry.kind === "check" && v ? { ...it, q: v.q } : it; };
  const passage = (i, s) => (source(i.source).slides[s] || {}).text || "";

  async function api(path, data, ms) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms || 25000);
    try {
      const r = await fetch("api/" + path, data ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), signal: ctl.signal } : { signal: ctl.signal });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "The server could not answer"); return j;
    } finally { clearTimeout(t); }
  }
  async function mark(i, it, answer, attempt, only) {
    const rubric = only ? only.map((n) => it.rubric[n]) : it.rubric;
    if (LIVE.on) {
      try { return await api("grade", { question: it.q, answer, attempt, rubric: rubric.map((p) => ({ point: p.t, passage: passage(i, p.s) })) }); }
      catch (e) { if (!G.canGrade(it)) return { pending: true }; const r = G.grade({ rubric }, answer); return { ...r, fallback: true }; }
    }
    return G.canGrade(it) ? G.grade({ rubric }, answer) : { pending: true };
  }

  async function check(idk) {
    const c = cur(); if (!c || busy) return;
    const i = idea(c.entry.idea), it = curItem();
    if (!idk && (!c.draft.trim() || (!c.conf && c.attempt === 1))) return;
    const isCheck = c.entry.kind === "check";
    if (idk) {
      if (c.attempt === 1) { c.first = { score: 0, points: it.rubric.map(() => ({ met: false, quote: null })), idk: true }; c.answer1 = ""; if (!c.conf) c.conf = 1; }
      return isCheck ? settleCheck(c.first) : settle();
    }
    busy = true; c.phase = "marking"; render();
    if (c.attempt === 1) {
      const r = await mark(i, it, c.draft, 1); busy = false; if (cur() !== c) return;
      c.answer1 = c.draft; c.ms = Date.now() - c.t0;
      /* faster than anyone types: flagged, never punished */
      c.fast = !c.filled && c.draft.trim().length >= 40 && c.draft.trim().length / (c.ms / 1000) > 12;
      if (r.pending) return hold(c, i, it);
      c.first = r;
      if (isCheck) return settleCheck(r);
      if (r.abstained) { c.phase = "self"; c.self = r.points.map((p) => p.met); return render(true); }
      if (r.score === 1) return settle();
      c.attempt = 2; c.draft = ""; c.phase = "hint"; return render(true);
    }
    const left = c.first.points.map((p, n) => (p.met ? -1 : n)).filter((n) => n >= 0);
    const r = await mark(i, it, c.draft, 2, left); busy = false; if (cur() !== c) return;
    c.answer2 = c.draft; c.second = r.pending ? null : { ...r, left }; settle();
  }

  function settle(score) {
    const c = cur(), q = S.sess, e = c.entry;
    c.before = JSON.stringify(S.eng);
    c.final = score ?? c.first.score;
    c.next = E.answer(S.eng, e, c.final, S.day, { confidence: c.conf, hints: c.attempt === 2 ? 1 + (c.step ? 1 : 0) : 0, pasted: c.pasted, fast: !!c.fast, idk: !!c.first.idk, self: !!c.selfMarked, ms: Math.min(6e5, Date.now() - c.t0), grader: c.first.grader || "self" });
    S.eng.ideas[e.idea].usedItems.push(c.n);
    c.phase = "done"; q.results.push({ idea: e.idea, kind: e.kind, score: c.final }); render(true);
  }
  function settleCheck(r) {
    const c = cur(), q = S.sess, sc = r.abstained ? null : r.score;
    c.before = JSON.stringify(S.eng);
    if (sc !== null) E.answer(S.eng, c.entry, sc, S.day, { confidence: c.conf, weekly: true, pasted: c.pasted, fast: !!c.fast, idk: !!r.idk, ms: Math.min(6e5, Date.now() - c.t0) });
    else S.eng.ideas[c.entry.idea].lastCheck = S.day;
    q.checkScores.push(sc); q.results.push({ idea: c.entry.idea, kind: "check", score: sc, first: r, n: c.n });
    advance();
  }
  function advance() {
    const q = S.sess, c = q.cur, last = q.results[q.results.length - 1];
    if (last && last.idea === c.entry.idea && last.score !== null) q.misses = last.score < 1 ? q.misses + 1 : 0;
    q.at++;
    if (q.misses >= 3) { q.easier = true; q.misses = 0; easierNext(q); }
    const nx = q.queue[q.at];
    if (c.entry.kind === "check" && (!nx || nx.kind !== "check")) { E.recordCheck(S.eng, S.day, q.checkScores); q.cur = null; return go("checkresult"); }
    openQuestion();
  }
  /* After three misses in a row, bring forward the remaining idea with the best record. */
  function easierNext(q) {
    const rest = q.queue.slice(q.at); if (rest.length < 2 || rest[0].kind === "check") return;
    const rec = (e) => { const l = S.eng.ideas[e.idea]?.log || []; return l.length ? l.reduce((a, b) => a + b.score, 0) / l.length : 0; };
    rest.sort((a, b) => rec(b) - rec(a)); q.queue = [...q.queue.slice(0, q.at), ...rest];
  }
  function finishSession() { S.sess.cur = null; S.sess.finished = true; flushPending(); go("today", { tab: "today" }); }

  /* Gemini did not answer and there is no built-in marking for this question: keep the answer, mark it later. */
  function hold(c) {
    if (c.entry.kind === "check") return settleCheck({ abstained: true, points: [] });
    S.pending.push({ entry: c.entry, n: c.n, answer: c.draft, day: S.day, conf: c.conf }); c.phase = "held"; render(true);
  }
  async function flushPending() {
    if (!LIVE.on || !S.pending.length) return;
    const left = [];
    for (const p of S.pending) { const i = idea(p.entry.idea), it = i && i.items[p.n]; if (!it || !S.eng.ideas[p.entry.idea]) continue; const r = await mark(i, it, p.answer, 1); if (r.pending) left.push(p); else { E.answer(S.eng, p.entry, r.abstained ? 0.5 : r.score, p.day, { confidence: p.conf, late: true }); toast(`A saved answer was marked: ${r.points.filter((x) => x.met).length} of ${it.rubric.length} points.`); } }
    S.pending = left; save();
  }

  /* ---------- new sources ---------- */
  let work = null;
  async function readSource() {
    work = { at: 0, steps: ["Reading 19 slides", "Finding the ideas that matter", "Checking each answer point against its slide"] }; go("reading");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (let k = 1; k <= 3; k++) { await new Promise((r) => setTimeout(r, still ? 0 : 480)); if (S.view !== "reading") return; work.at = k; render(); }
    await new Promise((r) => setTimeout(r, still ? 0 : 260)); if (S.view === "reading") { S.pick = suggestions().slice(0, budget()).map((i) => i.id); go("ideas"); }
  }
  async function askGemini(title, passages, unitName, file) {
    if (busy) return; busy = true;
    work = { at: 1, steps: [`Reading ${plural(passages.length, unitName)}`, "Gemini is finding key ideas and writing questions", "Checking each answer point against the source"], live: true }; go("reading");
    try {
      const r = await api("ideas", { title, passages, have: Object.keys(S.eng.ideas).map((id) => idea(id)?.text).filter(Boolean) }, 80000);
      if (!r.ideas.length) throw new Error("No idea passed the checks. Try a longer or clearer text.");
      const id = "u-" + Date.now().toString(36);
      S.custom = { source: { id, course: "eco", title, file: file || title, added: E.iso(S.day), unit: unitName, slides: Object.fromEntries(passages.map((p) => [p.id, { title: p.title || "", text: p.text }])) },
        ideas: r.ideas.map((x, n) => ({ id: `${id}-${n + 1}`, source: id, rank: n + 1, slides: x.passages.join(", "), text: x.text, items: x.items })) };
      S.gen = { checked: r.checked, supported: r.supported, dropped: r.dropped, model: r.model };
      S.pick = suggestions().slice(0, budget()).map((i) => i.id); busy = false; if (S.view === "reading") go("ideas");
    } catch (e) { busy = false; S.custom = null; S.gen = null; if (S.view === "reading") { go("notebook", { course: "eco" }); toast(`${e.message}. The saved ideas for Lecture 7 still work.`.replace("..", ".")); } }
  }
  function splitText(t) {
    const marked = t.split(/\n(?=\s*(?:slide|page)\s*\d+)/i).map((x) => x.trim()).filter(Boolean);
    let parts = marked.length > 2 ? marked : t.split(/\n\s*\n|\f/).map((x) => x.trim()).filter(Boolean);
    if (parts.length < 2) parts = (t.match(/[^.!?]+[.!?]+/g) || [t]).reduce((a, s) => { const l = a[a.length - 1]; if (l && l.length < 450) a[a.length - 1] = l + s; else a.push(s.trim()); return a; }, []);
    return parts.slice(0, 60).map((x, n) => ({ id: String(n + 1), title: "", text: x.slice(0, 1500) }));
  }
  async function warmVariants() {
    if (!LIVE.on) return;
    for (const e of queue().filter((x) => x.kind === "check")) {
      const i = idea(e.idea), p = pickItem(i, "check"); if (!p || p.it.numeric || S.variants[e.idea]) continue;
      api("variant", { question: p.it.q, rubric: p.it.rubric.map((x) => x.t), passages: p.it.rubric.map((x) => passage(i, x.s)), practised: i.items.filter((x) => x.type !== "check").map((x) => x.q) }, 15000)
        .then((v) => { if (v.ok && !(cur() && cur().entry.idea === e.idea)) { S.variants[e.idea] = { q: v.question, run: v.sharedRun, model: v.model }; save(); } }).catch(() => {});
    }
  }

  /* ================= drawing ================= */
  const dots = (c) => `<span class="dots" aria-hidden="true">${["kept", "slipping", "new"].map((k) => `<i class="dot ${k}"></i>`.repeat(c[k])).join("")}</span>`;
  const nums = (c) => `<span class="nums">kept <b>${c.kept}</b>, slipping <b class="${c.slipping ? "red" : ""}">${c.slipping}</b>, new <b>${c.new}</b></span>`;
  const slideBtn = (srcId, s, label) => `<button class="chip" data-act="slide" data-src="${esc(srcId)}" data-s="${esc(s)}">${label || `Open ${unit(source(srcId))} ${esc(s)}`}</button>`;
  const NAMES = { r1: "First review", r2: "Second review", r3: "Third review", requeue: "Back after a miss", exam: "Before the exam", check: "Monday check" };
  const low = (t) => (t.startsWith("Monday") ? t : t.toLowerCase());
  const back = (to, label) => `<div class="topbar"><button data-act="view" data-to="${to}" aria-label="Back">${ico.back}</button><span>${label || ""}</span><span style="width:44px"></span></div>`;
  const tabs = () => `<nav class="tabs" aria-label="App"><button data-act="tab" data-to="books" ${S.tab === "books" ? 'aria-current="page"' : ""}>Notebooks</button><button data-act="tab" data-to="today" ${S.tab === "today" ? 'aria-current="page"' : ""}>Today</button></nav>`;
  const svg = (d, w) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 2.2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ico = { back: svg('<path d="M15 5l-7 7 7 7"/>'), more: svg('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', 4), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
    yes: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#005a9c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-label="Got it"><path d="M4 13l5 5L20 6"/></svg>`,
    no: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#c8102e" stroke-width="2.6" aria-label="Missing"><circle cx="12" cy="12" r="8" stroke-dasharray="4 4"/></svg>` };

  function track(e, day) {
    const from = e.added, exam = E.nextExam(S.eng, e.course, day) || day + 21;
    const future = E.upcoming(e); let to = Math.max(exam, day, ...future); if (to - from < 14) to = from + 14;
    const x = (d) => Math.max(2, Math.min(98, ((d - from) / (to - from)) * 96 + 2)).toFixed(1);
    const nx = future[0];
    return `<div class="track" role="img" aria-label="${e.log.length} past answers. ${nx ? "Next on " + E.fmt(nx) : "Next before the exam"}">
      ${e.log.map((l) => `<i class="${l.score === 1 ? "full" : l.score ? "miss" : "zero"} ${l.kind === "check" ? "check" : ""}" style="left:${x(l.day)}%"></i>`).join("")}
      ${future.map((d) => `<i style="left:${x(d)}%"></i>`).join("")}
      <span class="l" style="left:0">${E.fmtShort(from)}</span>${nx && +x(nx) > 22 && +x(nx) < 74 ? `<span style="left:${x(nx)}%">next ${E.fmtShort(nx)}</span>` : ""}<span class="r" style="left:100%">exam ${E.fmtShort(to)}</span></div>`;
  }

  const V = {};
  V.turnon = () => {
    const c = S.settings, x = c.exams.eco, n = c.courses.length, bad = examError(), when = (k) => { const e = c.exams[k]; return e.mid ? `Mid-sem ${E.fmtShort(E.D(e.mid))}, end-sem ${E.fmtShort(E.D(e.end))}` : "No exam dates yet, so no pre-exam pass"; };
    return `<div class="pad"><div class="topbar"><span>Econometrics, ECO103</span></div>
      <h2 tabindex="-1">Keep what this notebook teaches you</h2>
      <p class="sub">New semester, clean start. Recall asks up to five short questions a day from your own slides.</p><p class="small only-s">A student concept for Gemini Notebook. Not a Google product.</p>
      <button class="row sect" role="switch" aria-checked="${c.courses.includes("eco")}" data-act="course" data-c="eco"><span><b>Recall for Econometrics</b></span><span class="toggle"></span></button>
      <button class="row" role="switch" aria-checked="${c.adult}" data-act="adult"><span><b>I am 18 or older</b><span class="small">Your answers are used only to plan your reviews. They never feed grades, and you can delete them at any time.</span></span><span class="toggle"></span></button>
      <div class="fields"><label class="f">Mid-sem<input type="date" id="exam-mid" data-exam="mid" value="${esc(x.mid)}" min="2027-01-11" max="2027-06-30"></label><label class="f">End-sem<input type="date" id="exam-end" data-exam="end" value="${esc(x.end)}" min="2027-01-11" max="2027-06-30"></label></div>
      <p class="err" id="exam-err" role="alert">${bad}</p>
      <div class="fields"><label class="f" style="grid-column:1/-1">Daily reminder<input type="time" id="reminder" value="${esc(c.reminder)}"></label></div>
      <div class="sect"><h3>Also keep</h3>${["mic", "fin", "bco"].map((k) => `<button class="row" role="switch" aria-checked="${c.courses.includes(k)}" data-act="course" data-c="${k}"><span>${course(k).name}<span class="small">${when(k)}</span></span><span class="toggle"></span></button>`).join("")}</div>
    </div><div class="foot"><p class="sum" id="sum">${c.adult ? `Recall is on for ${plural(n, "course")}. ${budget() * n || 6} new ideas a week.` : "Confirm you are 18 or older to turn it on."}</p><button class="btn" data-act="turnon" ${bad || !c.adult || !c.courses.includes("eco") ? "disabled" : ""}>Turn on Recall</button></div>`;
  };
  const examError = () => { const x = S.settings.exams.eco; if (!S.settings.courses.includes("eco")) return "This demo follows Econometrics, so keep it on."; if (!x.mid || !x.end) return "Add both exam dates. They decide when old ideas come back."; if (E.D(x.mid) <= DAY_ADD + E.EXAM_WINDOW) return "For this demo, choose a mid-sem from 20 February. New ideas pause in the last 10 days."; if (x.end <= x.mid) return "The end-sem has to be after the mid-sem."; return ""; };

  V.gap = () => {
    const per = {}; for (const a of S.eng.attempts) per[a.day] = (per[a.day] || 0) + 1;
    const weeks = []; for (let m = DAY0; m <= DAY_ADD; m += 7) weeks.push(m);
    const tot = S.eng.attempts.length, sess = Object.keys(per).length, sk = new Set(C.history.skipped.map(E.D));
    return `<div class="pad"><div class="topbar"><span>4 January to 9 February</span><span class="tag">Demo: simulated</span></div>
      <h2 tabindex="-1">Five weeks go by</h2><p class="sub">${sess} short sessions, ${tot} questions answered. No day had more than five.</p>
      <div class="cells"><span></span>${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<b>${d}</b>`).join("")}
      ${weeks.map((m) => `<span>${E.fmtShort(m)}</span>` + [0, 1, 2, 3, 4, 5].map((k) => { const d = m + k; if (d > DAY_ADD) return `<span></span>`; const n = per[d] || 0; return `<span class="cell ${sk.has(d) ? "skip" : ""}" data-n="${n}" aria-label="${E.fmt(d)}: ${sk.has(d) ? "skipped" : plural(n, "question")}">${sk.has(d) ? "skip" : n || ""}</span>`; }).join("")).join("")}</div>
      <p class="small sect">Blank days had nothing due. She skipped Republic Day, and the questions simply moved to the next days.</p></div>
      <div class="foot"><button class="btn" data-act="view" data-to="notebook">Go to Tuesday 9 February</button></div>`;
  };

  V.books = () => `<div class="pad"><h2 tabindex="-1" style="margin-top:10px">Notebooks</h2>
    ${Object.values(C.courses).map((c) => { const on = S.settings.courses.includes(c.id); const k = on ? E.counts(S.eng, c.id, S.day) : null; return `<button class="tally" ${on ? `data-act="book" data-c="${c.id}"` : "disabled"}><h3>${c.name}</h3>${on ? dots(k) : `<span class="small">Recall is off</span>`}<span class="nums">${on ? nums(k).replace('<span class="nums">', "").replace(/<\/span>$/, "") : c.code}</span></button>`; }).join("")}
    <p class="small sect">Recall covers up to 3 notebooks, so a day never needs more than five questions.</p>
    <button class="row" data-act="view" data-to="settings"><span>Reminder, pause and my data</span><span aria-hidden="true">&#8250;</span></button></div>${tabs()}`;

  V.notebook = () => {
    const c = course(S.course), eco = c.id === "eco", srcs = allSources().filter((s) => s.course === c.id && (s.id === C.lecture7Id ? S.l7 && !S.custom : s.id.startsWith("u-") ? S.l7 : true));
    const list = Object.values(S.eng.ideas).filter((i) => i.course === c.id).sort((a, b) => b.added - a.added || a.rank - b.rank), k = E.counts(S.eng, c.id, S.day), word = { kept: "Kept", slipping: "Slipping", new: "New" };
    return `<div class="pad">${back("books", c.code)}<h2 tabindex="-1">${c.name}</h2><p class="sub">${nums(k)}</p>
      ${eco && !S.l7 ? `<div class="sect hint"><h3>Lecture 7 Heteroskedasticity.pdf</h3><p class="small" style="font-size:15px;font-weight:400">19 slides, shared from WhatsApp today</p><button class="btn" style="margin:12px 0 4px" data-act="read">Add to this notebook</button>
        ${LIVE.on ? `<div class="center"><button class="link" data-act="paste">Use my own lecture text</button></div>` : ""}</div>` : ""}
      ${!E.canAdd(S.eng, c.id, S.day) ? `<p class="note"><b>New ideas are paused.</b> The mid-sem is in ${E.nextExam(S.eng, c.id, S.day) - S.day} days, so Recall only brings back what you already keep, slipping ideas first.</p>` : ""}
      <div class="sect"><h3>Ideas you are keeping</h3>${!list.length ? `<p class="sub">No ideas yet. This demo adds sources to Econometrics.</p>` : list.map((e) => { const i = idea(e.id), st = E.status(e, S.day); return `<div class="idea"><p>${esc(i.text)}</p>${track(e, S.day)}<p class="small" style="margin-top:4px"><i class="dot ${st}" style="display:inline-block;vertical-align:-2px;margin-right:6px"></i>${word[st]}</p></div>`; }).join("")}</div>
      <div class="sect"><h3>Sources</h3>${[...srcs].reverse().map((s) => `<div class="row"><span>${esc(s.title)}</span><span class="small" style="white-space:nowrap">${E.fmtShort(E.D(s.added))}</span></div>`).join("")}
      ${eco && S.l7 ? `<button class="link" data-act="ask-remove">Remove the newest source</button>` : ""}</div></div>${tabs()}`;
  };

  V.settings = () => `<div class="pad">${back("books", "Notebooks")}<h2 tabindex="-1">Recall settings</h2>
    <div class="fields"><label class="f" style="grid-column:1/-1">Daily reminder<input type="time" id="reminder" value="${esc(S.settings.reminder)}"></label></div>
    <button class="row" role="switch" aria-checked="${S.paused}" data-act="pause"><span><b>Pause Recall</b><span class="small">No questions and no notifications until you turn this off. Late questions wait in order.</span></span><span class="toggle"></span></button>
    <div class="sect"><h3>What Recall keeps about you</h3><p class="sub">Your typed answers, marks, how sure you felt and the time you took. In this prototype they stay in this browser.</p><p class="sub">They are never shown to teachers and never used for grades or ads.</p></div>
    <div style="margin-top:18px"><button class="btn line danger" style="border-color:var(--red)" data-act="ask-wipe">Delete my answers</button></div></div>${tabs()}`;

  V.paste = () => `<div class="pad">${back("notebook", "Add a source")}<h2 tabindex="-1">Use your own lecture text</h2><p class="sub">Paste text from your slides or notes. Gemini suggests ideas from this text only.</p>
    <label class="f sect">Name<input id="own-title" value="My lecture" maxlength="80"></label><label class="f" style="margin-top:12px">Text<textarea class="ta" id="own-text" style="margin-top:4px" placeholder="At least a few paragraphs"></textarea></label>
    <label class="link" style="cursor:pointer">Open a .txt or .md file<input type="file" id="own-file" accept=".txt,.md,text/plain" hidden></label><p class="small">Do not paste private or confidential material. The text goes to Google's Gemini API. On Google's free tier it may be used to improve Google's products.</p></div>
    <div class="foot"><button class="btn" data-act="own">Suggest ideas</button></div>`;

  V.reading = () => `<div class="pad">${`<div class="topbar"><span>Econometrics</span></div>`}<h2 tabindex="-1">Reading your lecture</h2><ul class="work sect">${work.steps.map((s, k) => `<li class="${k < work.at ? "done" : ""}">${k < work.at ? ico.yes : k === work.at ? '<i class="spin"></i>' : "<i></i>"}<span>${s}</span></li>`).join("")}</ul></div>`;

  V.ideas = () => {
    const b = budget(), list = suggestions(), src = S.custom ? S.custom.source : source(C.lecture7Id), n = S.pick.length;
    return `<div class="pad">${back("notebook", "Econometrics")}<h2 tabindex="-1">Which ideas should stay with you?</h2><p class="sub">${esc(src.title)}. Keep up to ${b} this week. The rest stays in your notebook.</p>
      <div style="margin-top:8px">${list.map((i) => { const on = S.pick.includes(i.id); return `<div><button class="pick" style="border:0;padding-bottom:0" role="checkbox" aria-checked="${on}" data-act="pick" data-i="${esc(i.id)}"><span class="box"></span><span>${esc(i.text)}</span></button><div style="padding:0 0 14px 40px;border-bottom:1px solid var(--rule)"><button class="chip" data-act="slide" data-src="${esc(src.id)}" data-s="${esc(i.items[0].rubric[0].s)}">${unit(src)}${/to|,/.test(i.slides) ? "s" : ""} ${esc(i.slides)}</button></div></div>`; }).join("")}</div></div>
      <div class="foot"><p class="small" style="text-align:center" id="pickn">${n} of ${b} this week</p><button class="btn" data-act="keep" ${n ? "" : "disabled"}>Keep ${plural(n, "idea")}</button></div>`;
  };

  V.kept = () => `<div class="pad"><div class="topbar"><span>Econometrics</span></div><h2 tabindex="-1">${plural(S.pick.length, "idea")} kept</h2><p class="sub">Your first question on ${S.pick.length === 1 ? "it" : "them"} comes tomorrow at ${time()}. That is all for today.</p>
    ${S.pick.map((id) => `<div class="idea"><p>${esc(idea(id).text)}</p>${track(S.eng.ideas[id], S.day)}</div>`).join("")}</div>
    <div class="foot"><button class="demo wide" data-act="jump" data-to="wed"><span class="tag">Demo</span>Go to tomorrow, ${time()}</button></div>`;

  V.lock = () => { const n = queue().length, q = queue()[0], monday = q && q.kind === "check", [d, num, mon] = E.fmt(S.day).split(" "), full = { Mon: "Monday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday" }[d];
    return `<div class="lock"><p class="t">${time().split(" ")[0]}</p><h2 class="d" tabindex="-1" style="font-weight:500">${full} ${num} ${mon === "Feb" ? "February" : mon}</h2>
      ${n ? `<button class="notif" data-act="opentoday"><span class="h"><span>Recall</span><span>now</span></span><b>${plural(n, "question")}, about ${n === 1 ? "a minute" : n + " minutes"}</b><span>${monday ? "Starts with your Monday memory check." : `First up: ${esc(first(idea(q.idea).text))}`}</span></button>` : `<div class="notif"><b>${S.paused ? "Recall is paused" : "Nothing is due today"}</b><span>${S.paused ? "No questions until you turn it back on." : "Recall stays quiet when there is nothing to ask."}</span></div><button class="notif" style="margin-top:12px" data-act="opentoday"><b>Open Recall anyway</b></button>`}
      <span class="grow"></span><p class="center"><span class="tag" style="color:#d3ecf6;border-color:#60c1e5">Demo: simulated notification</span></p></div>`; };
  const first = (t) => { const w = t.split(/[;:.]/)[0]; if (w.length <= 74) return w; const k = w.lastIndexOf(",", 74); return k > 34 ? w.slice(0, k) : w.slice(0, 72).replace(/\s\S*$/, "") + "\u2026"; };
  const stop = (t) => (/[.\u2026]$/.test(t) ? t : t + ".");

  V.today = () => {
    const done = S.sess && S.sess.day === S.day && (S.sess.finished || S.sess.skipped), mid = !S.paused && S.sess && S.sess.day === S.day && !done && (S.sess.at > 0 || !!S.sess.cur), q = mid ? S.sess.queue.slice(S.sess.at) : done ? [] : queue();
    const by = {}; for (const e of q) { const k = e.kind === "check" ? "check" : S.eng.ideas[e.idea].course; by[k] = (by[k] || 0) + 1; }
    const exam = E.nextExam(S.eng, "eco", S.day), end = S.day >= DAY_MON && done, r = done ? S.sess.results.filter((x) => x.kind !== "check") : [], full = r.filter((x) => x.score === 1).length;
    const head = done ? (S.sess.skipped ? `<h2 tabindex="-1">Skipped for today</h2><p class="sub">Nothing is lost and nothing piles up. These questions wait in order, five a day at most.</p>`
        : `<h2 tabindex="-1">Done for today</h2><p class="sub">${r.length ? `${full} of ${r.length} right on the first try. ` : ""}${r.length > full ? (r.length - full === 1 ? "The other one comes back in two days." : "The others come back in two days.") : r.length ? "Each one now rests a little longer." : ""}</p>`)
      : q.length ? `<h2 tabindex="-1" class="big">${plural(q.length, "question")}</h2><p class="sub">about ${q.length === 1 ? "a minute" : q.length + " minutes"}</p>
        <div class="split">${["check", ...S.settings.courses].filter((k) => by[k]).map((k) => `<div class="${k === "check" ? "chk" : ""}" style="--n:${by[k]}"><b>${by[k]}</b>${k === "check" ? "memory check" : course(k).short}</div>`).join("")}</div>`
      : `<h2 tabindex="-1">${S.paused ? "Recall is paused" : "Nothing is due today"}</h2><p class="sub">${S.paused ? "Turn it back on under Notebooks, then Reminder, pause and my data." : "Your next question comes when it will help you most."}</p>`;
    return `<div class="pad"><div class="topbar"><span>${E.fmt(S.day)}</span><span>${exam ? `Mid-sem in ${exam - S.day} days` : ""}</span></div>${head}
      ${q.length ? `<div style="margin-top:18px"><button class="btn" data-act="start">${mid ? "Carry on" : "Start"}</button></div><div class="center"><button class="link" data-act="skip">Skip today</button></div>` : ""}
      ${end ? `<div class="hint"><h3>That is the whole loop</h3><p style="font-size:16px;font-weight:400">Add a lecture, keep two ideas, answer a few questions a day, and see on Monday what stayed.</p><button class="link" data-act="jump" data-to="start">Start the demo again</button></div>`
        : done || !q.length ? `<div class="demos">${`<button class="demo wide" data-act="nextday"><span class="tag">Demo</span>Go to ${E.fmt(E.dow(S.day + 1) === 0 ? S.day + 2 : S.day + 1)}</button>`}${S.day < DAY_MON - 2 ? `<button class="demo wide" data-act="jump" data-to="mon"><span class="tag">Demo</span>Skip to Monday 15 Feb</button>` : ""}</div>` : ""}
      <div class="sect"><h3>What you are keeping</h3>${S.settings.courses.map((k) => { const n = E.counts(S.eng, k, S.day); return `<button class="tally" data-act="book" data-c="${k}"><b style="font-weight:600">${course(k).name}</b>${dots(n)}${nums(n)}</button>`; }).join("")}</div></div>${tabs()}`;
  };

  const progress = () => `<div class="prog" role="img" aria-label="Question ${S.sess.at + 1} of ${S.sess.queue.length}">${S.sess.queue.map((_, k) => `<i class="${k < S.sess.at ? "on" : k === S.sess.at ? "now" : ""}"></i>`).join("")}</div>`;
  const qtop = () => `<div class="topbar"><button data-act="leave" aria-label="Close and come back later">${ico.x}</button>${progress()}<button data-act="more" aria-label="More options for this question">${ico.more}</button></div>`;
  const answerBox = (c, label, ph) => `<div class="sheet"><textarea id="answer" aria-label="${label}" placeholder="${ph}" maxlength="1200" autocomplete="off" spellcheck="false">${esc(c.draft)}</textarea></div><p class="err" id="paste-note" role="alert"></p>`;
  const demoFill = (it, second) => { if (!it.full) return ""; return `<div class="demos"><span class="tag">Demo answers</span>${second || !it.part ? "" : `<button class="demo" data-act="fill" data-k="part">Half right</button>`}<button class="demo" data-act="fill" data-k="full">Full marks</button></div>`; };

  V.question = () => {
    const c = cur(), i = idea(c.entry.idea), it = curItem(), src = source(i.source), co = course(src.course), isCheck = c.entry.kind === "check", total = it.rubric.length;
    if (c.phase === "marking") return `<div class="pad">${qtop()}<p class="q">${esc(it.q)}</p><p class="said" style="margin-top:16px">${esc(c.draft)}</p><ul class="work sect"><li style="border:0"><i class="spin"></i><span>${isCheck ? "Saving your answer" : "Checking your answer against your slides"}</span></li></ul></div>`;
    if (c.phase === "held") return `<div class="pad">${qtop()}<h2 tabindex="-1">Saved. It will be marked shortly.</h2><p class="sub">The checker did not answer in time. Your answer is safe, and this idea keeps its place until it is marked.</p></div><div class="foot"><button class="btn" data-act="next">Next question</button></div>`;
    if (c.phase === "ask") return `<div class="pad">${qtop()}<p class="why">${isCheck ? `Memory check, ${co.name}. No hints.` : `${co.name}. ${NAMES[c.entry.kind]}.${c.easier ? " An easier one after three misses." : ""}`}</p><h2 class="q" tabindex="-1">${esc(it.q)}</h2>
        ${answerBox(c, "Your answer", "Answer in your own words")}
        <div class="conf" role="radiogroup" aria-label="How sure are you?"><h3>How sure are you?</h3><div class="pts">${[1, 2, 3, 4, 5].map((n) => `<button role="radio" aria-checked="${c.conf === n}" data-act="conf" data-n="${n}" aria-label="${n} of 5">${n}</button>`).join("")}</div><div class="ends"><span>Guessing</span><span>Certain</span></div></div>
        ${demoFill(it)}</div>
      <div class="foot"><button class="btn" id="check" data-act="check" ${c.draft.trim() && c.conf ? "" : "disabled"}>${isCheck ? "Save answer" : "Check my answer"}</button><div class="center"><button class="link" data-act="idk">I don't know</button></div></div>`;
    const f = c.first, got = f.points.filter((p) => p.met).length, sure = `You were ${c.conf}/5 sure; you got ${got} of ${total} points first time.`;
    if (c.phase === "hint") {
      const k = f.points.findIndex((p) => !p.met), p = it.rubric[k], ask = f.hint || p.ask || "What else belongs in this answer?", step = f.hint2 || p.step;
      return `<div class="pad">${qtop()}<div class="score"><h2 tabindex="-1">${got} of ${total} points</h2></div><p class="why">${esc(it.q)}</p>
        <div style="margin-top:8px">${f.points.map((x) => `<div class="pt">${x.met ? ico.yes : ico.no}<span>${x.met ? `<span class="said">${esc(x.quote)}</span>` : "Still missing"}</span></div>`).join("")}</div>
        ${f.fallback ? `<p class="small" style="margin-top:8px">Gemini did not answer, so the built-in checker marked this.</p>` : ""}
        <div class="hint"><span class="small">Hint</span><p>${esc(ask)}</p>${c.step && step ? `<p style="margin-top:10px">${esc(step)}</p>` : ""}<div style="display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center">${slideBtn(i.source, p.s)}${!c.step && step ? `<button class="link" data-act="step">Another hint</button>` : ""}</div></div>
        ${answerBox(c, "Add what is missing", "Add what is missing")}${demoFill(it, true)}</div>
        <div class="foot"><button class="btn" id="check" data-act="check" ${c.draft.trim() ? "" : "disabled"}>Try again</button><div class="center"><button class="link" data-act="idk">Show the answer</button></div></div>`;
    }
    if (c.phase === "self") return `<div class="pad">${qtop()}<h2 tabindex="-1">This one is hard to call</h2><p class="sub">Two readings of your answer gave different marks, so you decide. Tick what you said.</p><p class="said" style="margin-top:12px">${esc(c.answer1)}</p>
        <div style="margin-top:8px">${it.rubric.map((p, n) => `<button class="pick" role="checkbox" aria-checked="${!!c.self[n]}" data-act="selfpt" data-n="${n}"><span class="box"></span><span>${esc(p.t)}</span></button>`).join("")}</div></div>
        <div class="foot"><button class="btn" data-act="selfdone">Save my marks</button></div>`;
    /* done */
    const met = it.rubric.map((_, n) => f.points[n].met || !!(c.second && c.second.left && c.second.left.includes(n) && c.second.points[c.second.left.indexOf(n)].met)), all = met.every(Boolean), hinted = c.attempt === 2;
    const title = f.idk && !c.answer2 ? "Here is the answer" : f.score === 1 ? "Full marks" : all && hinted ? "Correct after a hint" : c.selfMarked ? `${got} of ${total} points` : "Here is what was missing";
    const nx = c.next.next, when = nx.length ? `Back on ${E.fmt(nx[0])}${nx[1] ? `, then ${E.fmt(nx[1])}` : ""}.` : c.entry.kind === "requeue" || c.entry.kind === "exam" || c.entry.kind === "r3" ? "This idea now rests until your exam revision." : "";
    return `<div class="pad">${qtop()}<h2 tabindex="-1">${title}</h2><p class="sub">${f.idk ? "Saying so counts as an attempt." : sure}</p>
      <div style="margin-top:8px">${it.rubric.map((p, n) => `<div class="pt">${met[n] ? ico.yes : ico.no}<span>${esc(p.t)}<br>${slideBtn(i.source, p.s, `${unit(src)} ${esc(p.s)}`)}</span></div>`).join("")}</div>
      ${f.fallback ? `<p class="small" style="margin-top:8px">Gemini did not answer, so the built-in checker marked this.</p>` : ""}
      <div class="next"><b>${when}</b>${c.final < 1 && nx.length > 1 ? `<br><span class="small">The first try is what counts, so it returns early.</span>` : ""}${track(S.eng.ideas[c.entry.idea], S.day)}</div>
      ${f.idk || c.selfMarked ? "" : `<button class="link" data-act="remark">This mark looks wrong</button>`}</div>
      <div class="foot"><button class="btn" data-act="next">${S.sess.at + 1 < S.sess.queue.length ? "Next question" : "Finish"}</button></div>`;
  };

  V.checkintro = () => { const n = S.sess.queue.filter((e) => e.kind === "check").length; return `<div class="memo" style="flex:1;margin:0;display:flex;flex-direction:column"><div class="topbar" style="color:#d3ecf6"><span>${E.fmt(S.day)}</span></div><h2 class="big" tabindex="-1" style="font-size:58px;margin-top:auto">Memory check</h2><p class="sub" style="font-size:20px;margin-top:14px">${plural(n, "question")}, no hints, on ideas you added three or more weeks ago.</p><p class="sub" style="margin-top:12px">It never counts towards a grade. It shows you what stayed.</p><div style="margin-top:auto"><button class="btn" style="background:#fff;color:var(--ink)" data-act="next0">Start the check</button></div></div>`; };

  V.checkresult = () => {
    const m = E.memory(S.eng, S.day), rs = S.sess.results.filter((r) => r.kind === "check"), left = S.sess.queue.length - S.sess.at, cs = S.eng.checks.slice(-3), out = rs.filter((r) => r.score === null).length;
    return `<div class="memo"><p>Memory score, last ${plural(cs.length, "check")}</p><h2 tabindex="-1" class="big" style="margin-top:8px">${pts(m.points)} of ${m.n}</h2><p class="sub">points</p>
      <div class="bars">${cs.map((c) => { const v = c.scores.filter((x) => x !== null); return `<div><span class="trk" aria-hidden="true">${c.scores.map((x) => `<i style="--h:${(x || 0) * 100}%"></i>`).join("")}</span>${E.fmtShort(c.day)}<br>${pts(v.reduce((a, b) => a + b, 0))} of ${v.length}</div>`; }).join("")}</div></div>
      <div class="pad"><div class="sect" style="margin-top:14px"><h3>Today's three</h3>${rs.map((r) => { const i = idea(r.idea), it = i.items[r.n]; return `<div class="pt">${r.score === 1 ? ico.yes : ico.no}<span><b style="font-weight:600">${esc(first(i.text))}</b><br><span class="small">${r.score === null ? "Too close to call, so it does not count" : `${r.first.points.filter((p) => p.met).length} of ${it.rubric.length} points`}</span><br><button class="link" style="min-height:36px" data-act="answer" data-i="${esc(r.idea)}" data-n="${r.n}">See the answer</button></span></div>`; }).join("")}</div>
      ${out ? `<p class="small" style="margin-top:8px">${plural(out, "answer")} left out of your score.</p>` : ""}</div>
      <div class="foot"><button class="btn" data-act="next0">${left > 0 ? `Go on: ${plural(left, "question")} left` : "Finish"}</button></div>`;
  };

  /* ---------- drawers inside the phone ---------- */
  const scatter = (kind) => { let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1, W = 300, H = 128, p = []; for (let k = 0; k < 64; k++) { const x = 8 + (k / 63) * (W - 16), t = k / 63, sp = 3 + 44 * t * t; p.push([x, (kind === "resid" ? H / 2 : H - 26 - t * 62) + rnd() * sp * (kind === "resid" ? 1 : 0.62)]); } return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${kind === "resid" ? "Residuals fan out from left to right" : "Points fan out around the line as x grows"}"><path d="${kind === "resid" ? `M0 ${H / 2}H${W}` : `M8 ${H - 26}L${W - 8} ${H - 88}`}" stroke="#005a9c" stroke-width="2.5"/>${p.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${Math.max(3, Math.min(H - 3, y)).toFixed(1)}" r="3" fill="#1b365d"/>`).join("")}</svg>`; };
  function drawer() {
    if (!sheet) return "";
    let b = "";
    if (sheet.k === "slide") { const s = source(sheet.src), keys = Object.keys(s.slides), at = keys.indexOf(String(sheet.s)), d = s.slides[keys[at]], hot = String(sheet.s) === String(sheet.from), u = unit(s);
      b = `<div class="topbar"><span>${esc(s.title)}</span><button data-act="shut" aria-label="Close">${ico.x}</button></div><div class="slide"><h3 tabindex="-1">${esc(d.title || `${u[0].toUpperCase() + u.slice(1)} ${keys[at]}`)}</h3><p>${hot ? `<mark>${esc(d.text)}</mark>` : esc(d.text)}</p>${d.figure ? scatter(d.figure) : ""}<div class="n"><span>${esc(s.file)}</span><span>${keys[at]}</span></div></div>
        <div class="pager"><button class="link" data-act="page" data-d="-1" ${at ? "" : "disabled style='visibility:hidden'"}>Previous</button><button class="link" data-act="page" data-d="1" ${at < keys.length - 1 ? "" : "disabled style='visibility:hidden'"}>Next</button></div>`; }
    if (sheet.k === "more") b = `<div class="topbar"><span>This question</span><button data-act="shut" aria-label="Close">${ico.x}</button></div><h3 tabindex="-1">Is something wrong with it?</h3><p class="sub">If the question or its answer is wrong, take it out. It will not count, and it goes for review.</p><div style="margin-top:16px"><button class="btn line" data-act="flag">This question is wrong</button></div>`;
    if (sheet.k === "remove") b = `<div class="topbar"><span>Remove a source</span><button data-act="shut" aria-label="Close">${ico.x}</button></div><h3 tabindex="-1">Remove ${esc((S.custom ? S.custom.source : source(C.lecture7Id)).title)}?</h3><p class="sub">Its ideas and questions leave your schedule and your memory score too.</p><div style="margin-top:16px;display:grid;gap:10px"><button class="btn" data-act="remove">Remove it</button><button class="btn line" data-act="shut">Keep it</button></div>`;
    if (sheet.k === "wipe") b = `<div class="topbar"><span>Delete my answers</span><button data-act="shut" aria-label="Close">${ico.x}</button></div><h3 tabindex="-1">Delete everything Recall knows about you?</h3><p class="sub">Answers, marks, schedule and memory score go. Your notebooks and slides stay. This cannot be undone.</p><div style="margin-top:16px;display:grid;gap:10px"><button class="btn" style="background:var(--red)" data-act="wipe">Delete my answers</button><button class="btn line" data-act="shut">Keep them</button></div>`;
    if (sheet.k === "answer") { const i = idea(sheet.i), it = i.items[sheet.n], r = S.sess.results.find((x) => x.idea === sheet.i && x.kind === "check"), v = S.variants[sheet.i]; b = `<div class="topbar"><span>Memory check</span><button data-act="shut" aria-label="Close">${ico.x}</button></div><h3 tabindex="-1">${esc(v ? v.q : it.q)}</h3><div style="margin-top:6px">${it.rubric.map((p, n) => `<div class="pt">${r.first.points[n]?.met ? ico.yes : ico.no}<span>${esc(p.t)}<br><button class="chip" data-act="slide" data-src="${esc(i.source)}" data-s="${esc(p.s)}">slide ${esc(p.s)}</button></span></div>`).join("")}</div>`; }
    return `<div class="veil" data-act="veil"><div class="drawer" role="dialog" aria-modal="true" aria-label="Details">${b}</div></div>`;
  }

  /* ================= notes beside the phone ================= */
  const dl = (rows) => `<dl>${rows.map(([t, d, g]) => `<div class="${g ? "gap" : ""}"><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>`;
  const WHY = { r1: (e) => `first review, the day after it was added`, r2: () => `second review, 6 days after the first`, r3: () => `third review, 14 days after the second`, requeue: () => `back 2 days after a miss`, exam: (e) => (E.status(e, S.day) === "slipping" ? "before the exam, slipping ideas come first" : "before the exam, longest unseen first"), check: (e) => `added ${E.fmtShort(e.added)}, last practised ${E.fmtShort(e.lastDay)}` };
  /* Every number here is worked out from this session's own log, or says plainly that it needs a pilot. */
  const PRICE = { item: (1500 * 0.30 + 250 * 2.50) / 1e6, source: (12000 * 0.15 + 3000 * 1.25) / 1e6 };
  function guardrails() {
    const at = S.eng.attempts, live = at.filter((a) => !a.simulated), learn = live.filter((a) => a.kind !== "check"), perDay = {}, ms = {};
    for (const a of at) perDay[a.day] = (perDay[a.day] || 0) + 1; for (const a of live) ms[a.day] = (ms[a.day] || 0) + (a.ms || 0);
    const mins = Object.values(ms).sort((a, b) => a - b).map((x) => x / 60000), med = mins.length ? mins[Math.floor((mins.length - 1) / 2)] : null;
    const idk = learn.filter((a) => a.idk).length, flags = S.eng.flags.length, self = learn.filter((a) => a.self).length, odd = live.filter((a) => a.fast || a.pasted).length, max = Math.max(0, ...Object.values(perDay));
    const items = at.filter((a) => a.day > S.day - 28).length, srcs = allSources().filter((s) => S.settings.courses.includes(s.course) && E.D(s.added) > S.day - 28 && E.D(s.added) <= S.day && (s.id !== C.lecture7Id || S.l7)).length, cost = (items * PRICE.item + srcs * PRICE.source) * 30 / 28;
    return { live: live.length, learn: learn.length, idk, flags, self, odd, max, med, items, srcs, cost };
  }
  function metrics() {
    if (!S.eng) return `<h2>Metrics and guardrails</h2><p class="live">Turn on Recall, or press any later step, and the numbers fill in.</p>`;
    const m = E.memory(S.eng, S.day), g = guardrails(), tag = (k, t) => `<span class="gr ${k}">${t}</span>`, pc = (a, b) => (b ? `${a} of ${b}` : "no live answers yet");
    return `<h2>Metrics and guardrails</h2>` + dl([
      ["WRL", `<b>Weekly Retained Learner?</b> ${tag(m.counts ? "ok" : "", m.counts ? "Yes" : "Not yet")}`],
      ["Active", `One scored learning answer this week. ${tag(m.active ? "ok" : "", m.active ? "Met" : "Not yet")}`],
      ["Measured", `${m.n} check questions in four weeks, at least 8 needed. ${tag(m.measured ? "ok" : "", m.measured ? "Met" : "Not yet")}`],
      ["Retained", `${m.dra === null ? "No score yet" : `${pts(m.points)} ÷ ${m.n} = ${Math.round(m.dra * 100)}%`}, bar 60%. ${tag(m.dra >= 0.6 ? "ok" : "", m.dra >= 0.6 ? "Met" : "Not yet")}`],
      ["Attempt first", `Answer opened before trying: ${pc(g.idk, g.learn)}. Limit 10%. ${tag(!g.learn ? "" : g.idk / g.learn <= 0.1 ? "ok" : "bad", !g.learn ? "Waiting" : g.idk / g.learn <= 0.1 ? "Inside" : "Over")}`, 1],
      ["Grounded", `Every answer point cites a slide. Questions flagged as wrong: ${g.flags}. Limit 2% confirmed. ${tag("", "Audit needed")}`],
      ["Marking", `Handed back to the student when unsure: ${pc(g.self, g.learn)}. Agreement with people, at least 0.70: ${tag("", "Not measured yet")}`],
      ["Small", `Most questions in a day: ${g.max}, limit 5. Session: ${g.med === null ? "none yet" : g.med < 1 ? "under a minute" : `${g.med.toFixed(1)} minutes`}, limit 6. ${tag(g.max <= 5 && (g.med === null || g.med <= 6) ? "ok" : "bad", g.max <= 5 && (g.med === null || g.med <= 6) ? "Inside" : "Over")}`],
      ["Honest", `Pasted or too fast to be typed: ${pc(g.odd, g.live)}. Flagged, never punished.`],
      ["Low stakes", `Nothing is sent to teachers. ${tag("ok", "By design")}`],
      ["Private", `18 and over, pause and delete in settings. ${tag("ok", "Built in")}`],
      ["Cost", `About US$${g.cost.toFixed(2)} a month: ${g.items} answers and ${g.srcs} new sources in 28 days at list prices. Limit US$0.45. ${tag(g.cost <= 0.45 ? "ok" : "bad", g.cost <= 0.45 ? "Inside" : "Over")}`]
    ]) + `<p class="live">Worked out from this demo's own log. One simulated student cannot prove a target; the pilot does that.</p>`;
  }
  function notes() {
    if (panel) return metrics();
    const graderLine = LIVE.on ? `Gemini (${esc(LIVE.model)}) marks the answers live.` : "Gemini is not connected here. A built-in checker marks answers by looking for accepted phrases, so unusual wording can fool it.";
    let h = "", b = "";
    if (S.view === "turnon") { h = "Why six ideas a week"; const n = S.settings.courses.length; b = dl([["27 slots", "5 questions on 6 days is 30. The Monday check uses 3 of them."], ["4.15 each", "In its first three weeks an idea needs 3 reviews and, at the miss rates we assume, 1.15 repeats."], ["6 ideas", `27 ÷ 4.15 is 6.5, rounded down. That is ${budget()} a week for ${n === 1 ? "one course" : `each of ${n} courses`}.`], ["Exam dates", "From 10 days before an exam, slipping ideas in that course move up the queue.", 1]]); }
    else if (S.view === "gap") { h = "Where the numbers come from"; b = dl([["The rules", "Each idea comes back after 1 day, then 6 more, then 14 more. A miss brings it back once, 2 days later."], ["The student", "Scripted: which questions she missed was decided in advance."], ["The counts", "Nothing after this is typed in. Every count comes from replaying those weeks through the same scheduler you are about to use."]]); }
    else if (S.view === "settings") { h = "Privacy by default"; b = dl([["18 and over", "India's data law bars tracking or behavioural monitoring of anyone under 18. Its main duties start in May 2027, so version 1 is for adults only."], ["Less data", "Only answers, marks, confidence and time. No contacts, location or browsing."], ["Pause", "One tap. Opting out is a guardrail we track: 15% at most."], ["Delete", "Removes answers, marks and schedule at once.", 1]]); }
    else if (["books", "notebook"].includes(S.view)) { h = "Reading an idea's line"; b = dl([["The line", "Runs from the day an idea was added to the next exam, to scale."], ["Filled", "answered in full the first time"], ["Half red", "missed at least one point"], ["Square", "a Monday check"], ["Hollow", "still to come"], ["Slipping", "The last answer was not full marks, or the idea is more than 7 days late.", 1]]); }
    else if (["reading", "ideas", "paste"].includes(S.view)) { h = "Checks before a question reaches her"; const live = S.gen && S.custom, items = suggestions().flatMap((i) => i.items), n = items.reduce((a, i) => a + i.rubric.length, 0);
      b = dl([["Shape", "2 to 4 answer points for each question, each one tied to a slide."], ["Support", live ? `${S.gen.supported} of ${S.gen.checked} points were supported by the text they cite. The rest were dropped.` : `${n} answer points for these ${items.length} questions, each citing one slide.`], ["Sums", "Worked out again in code before a number is used."], ["Her choice", "No question is asked about an idea she did not keep."], ["Source", live ? `Written just now by Gemini (${esc(S.gen.model)}).${S.gen.dropped.length ? ` ${plural(S.gen.dropped.length, "item")} thrown out: ${esc([...new Set(S.gen.dropped.map((d) => d.why))].join("; "))}.` : ""}` : "A saved set, written for this demo.", 1]]) + (LIVE.on && S.view === "ideas" && !S.custom ? `<div class="live"><button class="demo" style="line-height:1.3" data-act="live7">Suggest them again with Gemini, live</button></div>` : ""); }
    else if (S.view === "kept") { h = "What happens next"; b = dl([[E.fmtShort(S.day + 1), "first review"], [E.fmtShort(S.day + 7), "second review, if the first is on time"], [E.fmtShort(S.day + 21), "third review, if both are on time"], ["Exam", "In the last 10 days, ideas that have finished their three reviews get one more, slipping ones first."]]); }
    else if (["lock", "today"].includes(S.view)) { const q = queue(), done = S.sess && S.sess.day === S.day && (S.sess.finished || S.sess.skipped); h = done ? "After this session" : "Why these questions today";
      if (done && S.day >= DAY_MON && !S.sess.skipped) return wrl();
      if (done) { const r = S.sess.results; b = r.length ? dl(r.map((x) => [x.score === null ? "no mark" : x.score === 1 ? "full" : x.score ? "half" : "none", `${esc(stop(first(idea(x.idea).text)))} ${E.upcoming(S.eng.ideas[x.idea] || { requeue: null, due: null }).slice(0, 1).map((d) => `Next on ${E.fmt(d)}.`).join("") || "Rests until revision."}`])) : dl([["Skipped", "Late questions keep their order. The limit stays at five a day, so a missed day never turns into a pile."]]); }
      else b = q.length ? dl(q.map((e, n) => [e.kind === "check" ? "check" : course(S.eng.ideas[e.idea].course).margin, `${esc(first(idea(e.idea).text))}: ${WHY[e.kind](S.eng.ideas[e.idea])}`])) : dl([["Empty", "No idea has reached its date, so there is no notification."]]);
      if (S.simNote) b += `<p class="live">${esc(S.simNote)}</p>`; }
    else if (S.view === "question") { const c = cur(), i = idea(c.entry.idea), it = curItem(), e = S.eng.ideas[c.entry.idea], isCheck = c.entry.kind === "check";
      const log = e.log.slice(-6).map((l) => [E.fmtShort(l.day), `${low(NAMES[l.kind])}, ${l.score === 1 ? "full marks" : l.score ? "half marks" : "no marks"}`]);
      if (["ask", "marking", "held"].includes(c.phase)) { h = isCheck ? "Why this one is a fair test" : "This idea so far";
        const v = S.variants[c.entry.idea], run = Math.max(...i.items.filter((x) => x.type !== "check").map((x) => G.sharedRun(it.q, x.q)), ...it.rubric.map((p) => G.sharedRun(it.q, passage(i, p.s))));
        b = isCheck ? dl([["Old enough", `Added ${E.fmt(e.added)}, ${S.day - e.added} days ago. The rule is 21 or more.`], ["Not fresh", `Last practised ${E.fmt(e.lastDay)}, ${S.day - e.lastDay} days ago. The rule is 7 or more.`], ["New words", `The longest run it shares with an earlier question or the slide is ${plural(run, "word")}. The limit is 5.`], ["Wording", v ? `Written by Gemini (${esc(v.model)}) for this check.` : "A saved question, written for this demo."], ["No hints", "One try. A blank or wrong answer brings no help until the check is over.", 1]])
          : dl([[E.fmtShort(e.added), "added"], ...log, [E.fmtShort(S.day), `<b style="font-weight:600">${low(NAMES[c.entry.kind])}, today</b>`], ["The answer", "stays hidden until she tries or says she doesn't know", 1]]); }
      else { const f = c.first, ps = f.passes; h = "How this was marked";
        const rows = it.rubric.map((p, n) => { const hide = c.phase === "hint" && !f.points[n].met; return [`${unit(source(i.source))} ${esc(p.s)}`, hide ? "not found yet, so it stays hidden" : `${esc(p.t)} ${f.points[n].met ? `<span class="hand">${esc(f.points[n].quote || "")}</span>` : c.phase === "self" ? "" : "Not in the first try."}`]; });
        b = dl([...rows, ["Two readings", ps ? `${LIVE.on && !f.fallback ? "Two separate passes" : "A strict and a generous one"} gave ${ps[0]} and ${ps[1]}. ${ps[0] === ps[1] ? "They agree, so the mark stands." : "They differ, so no mark is guessed."}` : f.idk ? "None needed." : "Marked by hand.", 1], ...(c.phase === "done" ? [["Schedule", c.final < 1 ? "The first try missed a point, so the idea comes back in 2 days. Its normal date does not move." : "Full marks on the first try, so the gap grows.", 1]] : [])]) + `<p class="live">${graderLine}</p>`; } }
    else if (S.view === "checkintro") { h = "What the check can use"; b = dl(S.sess.queue.filter((e) => e.kind === "check").map((e) => { const x = S.eng.ideas[e.idea]; return [E.fmtShort(x.added), `${esc(first(idea(e.idea).text))}, last practised ${E.fmtShort(x.lastDay)}`]; }).concat([["The rule", "Added 21 or more days ago, not practised in the last 7, and not checked in the last 28.", 1]])); }
    else if (S.view === "checkresult") return wrl();
    return `<h2>${h}</h2>${b}`;
  }

  function wrl() { let h, b; const m = E.memory(S.eng, S.day); h = "Would she count this week?"; b = dl([["Measured", `${m.n} check questions in four weeks. At least 8 are needed.`], ["Retained", `${pts(m.points)} ÷ ${m.n} is ${m.dra === null ? "not known" : Math.round(m.dra * 100) + "%"}. The bar is 60%.`], ["Studied", m.active ? "Yes, she has answered a learning question this week." : "Not yet. The check itself does not count, so she still has to answer one learning question."], ["Result", `<b style="font-weight:600">${m.counts ? "She is a Weekly Retained Learner." : !m.active && m.measured && m.dra >= 0.6 ? "She will be, once she answers one more question." : "She does not count this week."}</b>`, 1], ["Weekly Retained Learners", "is the north-star metric: students who studied this week and still know, without help, what they added three or more weeks ago.", 1]]);  return `<h2>${h}</h2>${b}`; }

  /* ---------- demo guide ---------- */
  function guide() {
    const steps = [["start", "Mon 4 Jan", "Turn on Recall"], ["add", "Tue 9 Feb", "Add Lecture 7"], ["wed", "Wed 10 Feb", "Answer five questions"], ["mon", "Mon 15 Feb", "Take the Monday check"]];
    const now = ["turnon", "gap"].includes(S.view) ? "start" : S.day <= DAY_ADD ? "add" : S.day < DAY_MON ? "wed" : "mon";
    return steps.map(([k, d, t]) => `<button class="step" data-act="jump" data-to="${k}" ${k === now ? 'aria-current="step"' : ""}><span>${d}</span><span>${t}</span></button>`).join("") + `<button class="step" data-act="panel" aria-pressed="${panel}"><span>Any time</span><span>${panel ? "Hide" : "Show"} metrics and guardrails</span></button>`;
  }
  const clock = () => `<p>${LIVE.on ? `Gemini is connected (${esc(LIVE.model)}).` : "Gemini is not connected here, so a built-in checker marks the answers."} Simulated parts carry a dashed line.</p><div class="acts"><button class="ghost" data-act="jump" data-to="start">Start again</button></div>`;

  let lastView = "";
  function render(focus) {
    const scr = $("screen"), keep = !focus && scr.scrollTop;
    scr.innerHTML = V[S.view](); if (keep) scr.scrollTop = keep; else if (focus) scr.scrollTop = 0;
    $("sheet-root").innerHTML = drawer(); $("phone").classList.toggle("locked", S.view === "lock"); $("phone").classList.toggle("dark", S.view.startsWith("check")); $("sb-time").textContent = time().split(" ")[0];
    const n = $("notes"); n.innerHTML = notes(); if (focus) n.scrollTop = 0;
    $("steps").innerHTML = guide(); $("clock").innerHTML = clock();
    $("strip").innerHTML = `<span>Demo, ${E.fmt(S.day)}</span><div><button data-act="over" data-k="notes">Why</button><button data-act="over" data-k="metrics">Metrics</button><button data-act="over" data-k="guide">Steps</button></div>`;
    drawOverlay();
    if (focus && S.view + (cur()?.phase || "") !== lastView) { const t = ($("sheet-root").querySelector('[tabindex="-1"]')) || scr.querySelector('[tabindex="-1"]'); if (t && document.activeElement !== document.body) t.focus({ preventScroll: true }); }
    lastView = S.view + (cur()?.phase || ""); save();
  }
  function drawOverlay() { $("overlay").innerHTML = !overlay ? "" : `<div class="over" role="dialog" aria-modal="true" aria-label="${overlay === "guide" ? "Demo steps" : overlay === "metrics" ? "Metrics and guardrails" : "Behind this screen"}"><div class="close"><button data-act="over" data-k="">Back to the phone</button></div>${overlay !== "guide" ? `<section class="notes">${overlay === "metrics" ? metrics() : notes()}</section>` : `<div class="guide">${document.querySelector(".guide h1").outerHTML}${document.querySelector(".guide .lede").outerHTML}${document.querySelector(".guide .fine").outerHTML}<nav>${guide()}</nav><div style="margin-top:18px;font-size:14px">${clock()}</div></div>`}</div>`; }
  function openSheet(x) { sheet = x; $("sheet-root").innerHTML = drawer(); $("sheet-root").querySelector('[tabindex="-1"]')?.focus({ preventScroll: true }); }

  /* ================= actions ================= */
  const A = {
    course(d) { const c = S.settings.courses, k = d.c; if (c.includes(k)) S.settings.courses = c.filter((x) => x !== k); else if (c.length >= E.MAX_COURSES) return toast("Recall covers up to 3 courses. Turn one off first."); else S.settings.courses = Object.keys(C.courses).filter((x) => c.includes(x) || x === k); render(); },
    adult() { S.settings.adult = !S.settings.adult; render(); },
    pause() { S.paused = !S.paused; render(); toast(S.paused ? "Paused. Nothing will be asked." : "Recall is back on."); },
    "ask-wipe"() { openSheet({ k: "wipe" }); },
    wipe() { try { localStorage.removeItem(KEY); } catch {} S = fresh(); panel = false; overlay = null; go("turnon"); toast("Deleted. Recall is off and knows nothing about you."); },
    panel() { if (window.matchMedia("(max-width: 760px)").matches) { overlay = "metrics"; return drawOverlay(); } panel = !panel; render(); $("notes").scrollTop = 0; },
    turnon() { if (!S.settings.adult || examError()) return; startReplay(); S.day = DAY_ADD; go("gap"); },
    view(d) { if (d.to === "notebook") S.tab = "books"; if (d.to === "books") S.tab = "books"; go(d.to); },
    tab(d) { S.tab = d.to; if (d.to === "today" && S.day <= DAY_ADD) { S.tab = "books"; return toast("Today's session is done. The next one is tomorrow morning."); } go(d.to === "books" ? "books" : "today"); },
    book(d) { S.tab = "books"; go("notebook", { course: d.c }); },
    read: readSource, paste() { go("paste"); },
    own() { const t = $("own-text").value.trim(), n = $("own-title").value.trim() || "My lecture"; if (t.length < 200) return toast("That is too short to find key ideas in. Add at least a few paragraphs."); askGemini(n, splitText(t), "part", n); },
    live7() { const s = source(C.lecture7Id); overlay = null; askGemini(s.title, Object.entries(s.slides).slice(1).map(([id, x]) => ({ id, title: x.title, text: x.text })), "slide", s.file); },
    pick(d) { const p = S.pick, b = budget(); if (p.includes(d.i)) S.pick = p.filter((x) => x !== d.i); else if (p.length >= b) return toast(`${b} of ${b} this week. Untick one to swap it.`); else S.pick = suggestions().map((i) => i.id).filter((x) => p.includes(x) || x === d.i); render(); document.querySelector(`[data-act="pick"][data-i="${CSS.escape(d.i)}"]`)?.focus({ preventScroll: true }); },
    keep() { if (!E.canAdd(S.eng, "eco", S.day)) return toast("New ideas are paused in the last 10 days before an exam."); keepIdeas(S.pick); go("kept"); },
    jump(d) { overlay = null; jump(d.to); }, nextday() { nextDay(); },
    opentoday() { go("today", { tab: "today" }); }, start: startSession, next0() { openQuestion(); },
    skip() { S.sess = { day: S.day, queue: [], at: 0, results: [], checkScores: [], skipped: true }; render(true); },
    leave() { if (!busy) go("today", { tab: "today" }); },
    conf(d) { cur().conf = +d.n; document.querySelectorAll('.conf [role="radio"]').forEach((b) => b.setAttribute("aria-checked", b.dataset.n === d.n)); ready(); save(); },
    fill(d) { const c = cur(), it = curItem(); if (!it[d.k]) return; c.draft = it[d.k]; c.filled = true; const t = $("answer"); t.value = c.draft; if (!c.conf && c.phase === "ask") A.conf({ n: d.k === "part" ? "4" : "5" }); ready(); save(); $("check").scrollIntoView({ block: "nearest" }); },
    check() { check(false); }, idk() { check(true); }, step() { cur().step = true; render(); },
    next() { advance(); },
    selfpt(d) { const c = cur(); c.self[d.n] = !c.self[d.n]; render(); document.querySelector(`[data-act="selfpt"][data-n="${d.n}"]`)?.focus({ preventScroll: true }); },
    selfdone() { const c = cur(); c.selfMarked = true; c.first = { ...c.first, points: c.self.map((m, n) => ({ met: !!m, quote: m ? c.first.points[n].quote || "ticked by you" : null })), grader: "self", passes: null }; c.first.score = G.SCORE(c.self.filter(Boolean).length, c.self.length); if (c.before) { S.eng = JSON.parse(c.before); S.sess.results.pop(); } c.second = null; c.attempt = 1; settle(c.first.score); },
    remark() { const c = cur(); c.self = c.first.points.map((p) => p.met); c.phase = "self"; render(true); },
    more() { openSheet({ k: "more" }); }, "ask-remove"() { openSheet({ k: "remove" }); }, answer(d) { openSheet({ k: "answer", i: d.i, n: +d.n }); },
    flag() { const c = cur(), id = c.entry.idea; if (c.phase === "done" && c.before) { S.eng = JSON.parse(c.before); S.sess.results.pop(); } S.eng.removedItems.push(id + ":" + c.n); S.eng.flags.push({ idea: id, item: c.n, day: S.day }); const same = S.eng.flags.filter((f) => idea(f.idea).source === idea(id).source).length;
      const e = S.eng.ideas[id]; if (!pickItem(idea(id), "r1")) { e.due = null; e.requeue = null; e.state = "resting"; }
      sheet = null; toast(same >= 2 ? "Removed. Two flags on this lecture, so its questions will be written again." : "Removed. It will not count, and it has gone for review.");
      if (c.entry.kind === "check") { S.sess.at++; const nx = S.sess.queue[S.sess.at]; if (!nx || nx.kind !== "check") { E.recordCheck(S.eng, S.day, S.sess.checkScores); S.sess.cur = null; return go("checkresult"); } return openQuestion(); }
      S.sess.at++; openQuestion(); },
    remove() { const id = S.custom ? S.custom.source.id : C.lecture7Id; E.removeSource(S.eng, id); if (S.sess && S.sess.cur && !S.eng.ideas[S.sess.cur.entry.idea]) S.sess.cur = null; S.custom = null; S.gen = null; S.l7 = S.day > DAY_ADD; sheet = null; render(true); toast("Removed, with its ideas and questions."); },
    slide(d) { openSheet({ k: "slide", src: d.src, s: d.s, from: d.s, prev: sheet }); }, page(d) { const k = Object.keys(source(sheet.src).slides); openSheet({ ...sheet, s: k[k.indexOf(String(sheet.s)) + +d.d] ?? sheet.s }); },
    shut() { const p = sheet && sheet.prev; if (p) return openSheet(p); sheet = null; $("sheet-root").innerHTML = ""; ($("answer") || $("screen").querySelector('[tabindex="-1"]'))?.focus({ preventScroll: true }); }, veil(d, el, ev) { if (ev.target === el) A.shut(); },
    over(d) { overlay = d.k || null; drawOverlay(); document.querySelector(".over button")?.focus(); }
  };
  const ready = () => { const c = cur(), b = $("check"); if (b && c) b.disabled = !(c.draft.trim() && (c.conf || c.attempt === 2)); };

  document.addEventListener("click", (ev) => { const el = ev.target.closest("[data-act]"); if (!el || el.disabled) return; const f = A[el.dataset.act]; if (f) f(el.dataset, el, ev); });
  document.addEventListener("input", (ev) => { if (ev.target.id === "answer" && cur()) { cur().draft = ev.target.value; ready(); save(); } });
  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset.exam) { S.settings.exams.eco[t.dataset.exam] = t.value; $("exam-err").textContent = examError(); document.querySelector('[data-act="turnon"]').disabled = !!examError() || !S.settings.adult; save(); }
    if (t.id === "reminder" && t.value) { S.settings.reminder = t.value; save(); }
    if (t.id === "own-file" && t.files[0]) { if (t.files[0].size > 400000) return toast("That file is too large. Use one under 400 KB."); t.files[0].text().then((x) => { $("own-text").value = x.slice(0, 60000); $("own-title").value = t.files[0].name.replace(/\.\w+$/, ""); }); }
  });
  document.addEventListener("paste", (ev) => { if (ev.target.id !== "answer" || !cur()) return; ev.preventDefault(); cur().pasted = true; $("paste-note").textContent = "Pasted text is not marked. Type it in your own words, however short."; });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") { if (sheet) A.shut(); else if (overlay) A.over({ k: "" }); } if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey) && ev.target.id === "answer") check(false); });

  function boot() {
    const s = load();
    if (s) { S = s; if (S.view === "reading") S.view = "notebook"; const c = cur(); if (c && c.phase === "marking") c.phase = "ask"; if (S.view === "question" && !c) S.view = "today"; if (!V[S.view]) S = fresh(); }
    try { render(); } catch (e) { console.error(e); S = fresh(); render(); }
    fetch("api/health").then((r) => (r.ok ? r.json() : null)).then((h) => { if (h && h.app === "recall-loop" && h.live) { LIVE = { on: true, model: h.model }; if (S.view !== "question") render(); else { $("clock").innerHTML = clock(); } } }).catch(() => {});
  }
  boot();
  window.__RL = { get S() { return S; } };
})();
