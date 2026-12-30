# Recall Loop: Round 2 prototype

A clickable prototype for Product Decode 2026 (Gemini Notebook case). It is a student concept, not a Google product.

It covers the six screens in section 13.2 of the brief: turn on Recall, add a source and keep key ideas, Today, question, feedback with hints, and the Monday check. Nothing from the "later" column is in it. It uses the same colours, fonts, dates, questions and numbers as the Round 1 deck.

**Live demo:** https://agastyab14.github.io/recall-loop/ (the hosted build in `hosted/`, served from the separate repo `agastyab14/recall-loop`).

Team Stochastic Processes, IIM Amritsar: Agastya Banerjee, Kishore Singh, Harshit Mishra.

New for Round 2: a live **Metrics and guardrails** panel, an 18-and-over switch, pause and delete, exam dates for every course, no new ideas in the last 10 days before an exam, and flags for answers typed too fast.

## Run it

You need Node 20 or newer. There is nothing to install.

```
node server.js
```

Open http://localhost:3000. Without a Gemini key the app still works from start to finish, using a built-in checker.

## Or open one file

`node tools/build-standalone.js` writes `dist/recall-loop.html`: the whole app in one file with the built-in checker. It opens by double-click or on any static host.

## Connect Gemini

1. Get an API key from Google AI Studio.
2. Copy `.env.example` to `.env` and put the key after `GEMINI_API_KEY=`.
3. Run `npm run check:gemini`. It tries marking, key ideas and new wording once each and says what failed.
4. Start the server again. The left panel now says "Gemini is connected".

With Gemini connected, these run live: marking and hints, key ideas and questions (press "Suggest them again with Gemini, live", or use your own lecture text), the grounding check, and new wording for Monday check questions.

The key stays on the server. Never put it in a file inside `public/`, and never commit `.env`.

## Put it online

The link must open on a phone, in a private window, without a sign-in.

- **Vercel (simplest).** Push this folder to a GitHub repository, import it in Vercel, add `GEMINI_API_KEY` under Environment Variables, deploy. `public/` is served as the site and `api/` as functions.
- **Google AI Studio.** In Build mode choose "Import from GitHub". Add the key in the Secrets panel. AI Studio's default web app uses React, and its help page does not say how it treats a plain Node project, so check the preview before you rely on it. Its help page also does not say whether viewers must sign in.
- **Cloud Run.** Run `gcloud run deploy recall-loop --source . --allow-unauthenticated --set-env-vars GEMINI_API_KEY=...`. The Dockerfile is included. Charges may apply.

Each visitor's Gemini calls count against your key. The server limits one visitor to 40 calls a minute, but a public link can still use up a free quota, so watch it during judging. If Gemini stops answering, the built-in checker takes over for the prepared questions.

## Before you submit

- [ ] Run `npm run check:gemini` with your key.
- [ ] Open the link on a phone, in a private window, on mobile data.
- [ ] Play all four steps once with Gemini connected.
- [ ] Have two team members mark the 60 answers in `eval/answers.json` themselves, then run `npm run eval` and `npm run eval -- --gemini`.
- [ ] Record the video with the same answers as the script: "Still unbiased, just less efficient.", confidence 4, then the retry.

## What is real and what is simulated

| Real | Simulated, marked with a dashed line on screen |
|---|---|
| The scheduler: 1, 7 and 21 days, two-day repeats, five a day, the pre-exam pass, Monday check rules | The notification |
| Every count on Today and in the notebooks | Jumping to another day, and the answers played for days you skip |
| Marking, hints, slide links, confidence feedback, self-marking when the checker is unsure | The five weeks before 9 February: which questions the student missed was scripted |
| The Monday memory score | Without a Gemini key: the key ideas and check wording are a saved set |

The counts are not typed in. `history` in `public/content.js` lists the misses, and `engine.js` replays all 80 answers through the same rules the demo uses. That replay produces the numbers in the brief: 2, 2 and 1 questions on Wed 10 Feb; Econometrics kept 6, slipping 2, new 2; and a memory score of 7 of 9 if all three Monday answers are right.

## Where things are

| File | What it holds |
|---|---|
| `public/content.js` | Lecture 7, 18 earlier sources, 30 ideas, 42 questions with rubrics and hints |
| `public/engine.js` | The scheduling rules (sections 7.4 and 8.4) and the memory score (9.1) |
| `public/grader.js` | The built-in checker |
| `public/app.js` | Screens, the demo clock, and the metrics and guardrails panel |
| `api/_gemini.js` | Prompts P1, P1-check, P2 and P3 (section 13.5) and the checks in code |
| `eval/` | 60 sample answers and the agreement script |
| `docs/` | The Lecture 7 PDF for the video, and font licences |
| `hosted/` | The build that runs at the live demo link: one file, no server and no network calls, with a strict content security policy and a no-index rule |

`npm test` runs 69 checks: 400 random students over a full semester, plus checks on dates, scheduling, citations, sums, the server, and 42 tricky answers (25 wrong, 17 right) for the built-in checker.

## Known limits

- **Gemini was not tested with a real key.** The routes follow Google's documentation and pass tests against a stand-in server. Test them with your key first.
- **The built-in checker matches phrases.** On its first run over the 30 held-out answers it agreed on 20 of the 25 it marked (kappa 0.68) and declined 5. That is below the brief's 0.70 gate. Its phrases were then widened using those same answers, so later figures are not a fair test. Do not quote them. The reference marks were drafted by AI, not by people. It now spots answers that deny a point ("the standard errors are not affected"); when a "not" makes an answer unclear, it asks the student to mark it. Unusual wording can still fool it.
- Lecture text is pasted or opened as .txt or .md. PDF reading is not included.
- Progress is saved in the visitor's own browser only. There is no account and no database.
- On Gemini's free tier Google may use the text to improve its products. Do not paste private material.
- Questions are not really written overnight here. The cost panel prices them at the half-price batch rate, which is the plan for a real launch.
- After 9 February no new Microeconomics or Finance ideas are added, so those days are lighter than a real week.

## Three places where the build differs from the brief

1. **Temperature.** Section 8.3 says temperature 0. Google's docs say the current Gemini models ignore that setting, so the code does not send it. Steadiness comes from a fixed rubric, a score worked out in code, and two passes that must agree.
2. **New wording for sums.** P3 keeps the rubric but asks for a new example. For a calculation that would make the answer key wrong, so sums always use the saved Monday question.
3. **The third Monday question** also asks what the assumption says, because section 8.2 needs at least two rubric points per question.
