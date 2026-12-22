# Wise Man

> “Therefore whosoever heareth these sayings of mine, and doeth them, I will liken him unto a wise man, which built his house upon a rock:” Matthew 7:24 (KJV)

Wise Man is a King James Version Bible study app. Its lessons are the Sola Scriptura studies: 99 weekly studies holding 359 lessons, shown exactly as written. Read a study, keep your own notes, and mark lessons finished.

The Zero to Hero studies also have scored quizzes: Quizzes 1 to 6, Tests 1 and 2 and a Final Exam for each, 225 in all, each question with its answer and proof verse from the study's own answer key. A Level 0 to 6 ladder opens the next Level when you pass a quiz with 75% or better. Scores measure understanding of the text only, never anyone's faith or standing with God.

The same studies are also published one per site at https://github.com/PERDANA-LLC (sola.scriptura.1 to sola.scriptura.108).

## The website

https://perdana-llc.github.io/wise.man/ is the GitHub Pages version (static, in `docs/`), built like the Wise AI site: no accounts; finished lessons, notes and quiz scores are kept in the visitor's own browser. Rebuild it after new studies with `npm run pages` in `web/`, then commit `docs/`.

## What is here

- `docs/`: the GitHub Pages site (made by `web/scripts/build-pages.mts`).
- `web/`: the Wise Man web app (Next.js, with accounts). See `web/README.md`.
- `web/content/`: the studies, quizzes and Level lists the app reads (`studies.json`, `studies/<n>/<i>.md`, `studies/<n>/<i>.quiz.json`).
- `tools/export_studies.py`: the script that makes `web/content` from the Sola Scriptura study folders.

## Run the web app

```bash
cd web
npm install
npm run build
npm start
```

Open http://localhost:3300. With no `DATABASE_URL` it keeps accounts, notes and scores in a local SQLite file; set `DATABASE_URL` to a Postgres database for hosting (Vercel with Neon).

## Deploy on Vercel

Import this repo in Vercel, set the Root Directory to `web`, add a Neon Postgres database (it sets `DATABASE_URL`), and deploy.
