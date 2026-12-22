# Wise Man web app (SaaS, v0.1)

Started 2026-12-18 at Thomas's request. Next.js 16 (App Router, TypeScript), built like ../../wise.ai/web. Storage: Postgres when `DATABASE_URL` is set (for Vercel), otherwise Node's built-in SQLite (`data/wise-man.db`, not in git).

## What works now

- Home, Studies (99 Sola Scriptura studies, search, newest or oldest first), study page (its lessons, finished marks), reader (section menu, mark finished, my notes), dashboard (lessons finished, studies complete, up next, studies started, my notes), pricing (beta, not on sale), sign up, log in, log out.
- Lessons come from ../../sola.scriptura through ../tools/export_studies.py, run by `scripts/copy-content.mjs` before every build or dev start into `./content` (not in git). Same publish rules as the public sola.scriptura.N sites.

- Scored quizzes: 225 quizzes, tests and final exams from the Zero to Hero packs, each question with its key. Write, show the key, mark yourself; best scores saved (table quiz_scores) and shown on the lesson, study and dashboard pages.

- Level 0 to 6 ladder on each Zero to Hero pack: passing Quiz N with 75% (PASS_PCT in lib/studies.ts) unlocks Level N+1; Test 1 after Quiz 3, Test 2 after Quiz 6, Final Exam after both tests.

## Run it on this Mac

```bash
npm install
npm run build
npm start
```

Then open http://localhost:3300 (Wise AI uses 3100, Wise Dollar 3200). A local test account is in `data/test-account.txt`.

Settings (optional): `DATABASE_URL` (Postgres), `WISEMAN_STUDIES_SRC` (sola.scriptura folder), `WISEMAN_CONTENT_DIR` (exported content), `WISEMAN_DATA_DIR` (SQLite folder).

## Tested 2026-12-18

Build passes. In the browser: sign up with the test account, studies list and search ("grace" finds 8), reader for study 1 lesson 2 and study 108, mark finished, save a note, dashboard shows both.

## GitHub Pages version

`npm run pages` builds a static copy of the site into `../docs` (home, studies with search, each study with its ladder, each lesson with notes and a finished button, every quiz, My progress). No accounts: progress, notes and scores are saved in the browser (localStorage, key `wiseman.progress`). GitHub Pages serves `main` `/docs` at https://perdana-llc.github.io/wise.man/.

## Public repo and Vercel

Public repo: https://github.com/PERDANA-LLC/wise.man (update with `../publish-public.sh "message"`). It carries web/content, so Vercel builds without sola.scriptura. Vercel: import the repo, Root Directory `web`, add Neon Postgres (sets `DATABASE_URL`), deploy.

## Not built yet

Hosting (Vercel and Neon, needs Thomas's OK and accounts), email verification and password reset, payments, class or church dashboards.
