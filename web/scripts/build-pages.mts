// Builds the GitHub Pages version of Wise Man: a static site in ../docs, made from the
// same exported studies the web app reads (./content). No accounts or database:
// finished lessons, notes and quiz scores are kept in the visitor's own browser
// (localStorage), like the Wise AI site.
//
// Run from web/:  npm run pages   (then commit ../docs; GitHub Pages serves main /docs)
import fs from "node:fs";
import path from "node:path";
import {
  getStudies, getQuiz, renderDoc, shortTitle, minutes, studyWords, quizCount, totalDocs, inline, PASS_PCT,
  type Study, type Doc,
} from "../lib/studies.ts";

const root = path.resolve(process.cwd(), "..");
const out = path.join(root, "docs");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// KJV text checked word for word against the public-domain KJV (scrollmapper) on 2026-12-18.
const MATT = "Therefore whosoever heareth these sayings of mine, and doeth them, I will liken him unto a wise man, which built his house upon a rock:";
const PROV = "Wisdom is the principal thing; therefore get wisdom: and with all thy getting get understanding.";

const css = fs.readFileSync(path.join(process.cwd(), "app", "globals.css"), "utf8");
const studies = getStudies();
if (studies.length === 0) throw new Error("No studies in ./content. Run the export first.");
const newest = [...studies].sort((a, b) => b.n - a.n);

const studyFile = (n: number) => `study-${n}.html`;
const lessonFile = (n: number, i: number) => `lesson-${n}-${i}.html`;
const quizFile = (n: number, i: number, id: string) => `quiz-${n}-${i}-${id}.html`;

function page(title: string, body: string, active = "") {
  const nav = [["index.html", "Home"], ["studies.html", "Studies"], ["my.html", "My progress"]]
    .map(([h, t]) => `<a href="${h}"${active === h ? ' style="color:var(--accent)"' : ""}>${t}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Wise Man</title>
<meta name="description" content="Wise Man: King James Version Bible studies from Sola Scriptura. Read, keep notes, take the quizzes and climb Levels 0 to 6.">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="top"><div class="wrap row"><a class="brand" href="index.html">Wise <span>Man</span></a><nav>${nav}</nav></div></header>
<main>${body}</main>
<footer class="foot"><div class="wrap row"><span>Wise Man · KJV studies from Sola Scriptura · <em>“${PROV}”</em> Proverbs 4:7 (KJV)</span><span>Progress and notes are saved in this browser only.</span></div></footer>
<script src="progress.js"></script>
</body>
</html>
`;
}

const studyMeta = (s: Study) =>
  `${s.docs.length} ${s.docs.length === 1 ? "lesson" : "lessons"} · about ${minutes(studyWords(s))} min${quizCount(s) ? ` · ${quizCount(s)} quizzes` : ""}`;

const studyCard = (s: Study) =>
  `<a href="${studyFile(s.n)}" class="card lessonrow" data-study="${s.n}" data-keys="${s.docs.map((d) => `${s.n}.${d.i}`).join(" ")}">` +
  `<span class="num">${s.n}</span><span style="flex:1;min-width:0"><b class="clip">${esc(shortTitle(s.title))}</b>` +
  `<span class="muted small">${studyMeta(s)}<span class="sdone"></span></span></span></a>`;

// The Level 0 to 6 ladder of one pack: rows carry the rules; progress.js locks and unlocks them.
function ladderHtml(s: Study, d: Doc, readHref: string) {
  if (!d.levels.length) return quizListHtml(s, d);
  const key = `${s.n}.${d.i}`;
  const rows = d.levels.map((l) => {
    const qid = `quiz-${l.n}`;
    const has = d.quizzes.some((q) => q.id === qid);
    const need = l.n <= 1 ? "" : `quiz-${l.n - 1}`;
    return `<div class="lrow" data-key="${key}" data-q="${has ? qid : ""}" data-need="${need}" data-level="${l.n}">
<span class="lv">${l.n}</span><span class="lname"><b>Level ${l.n}. ${esc(l.name)}</b><a href="${readHref}#${l.slug}" class="small">Read this Level</a></span>
<span class="lquiz">${has ? `<a class="btn small go" href="${quizFile(s.n, d.i, qid)}">Take Quiz ${l.n}</a>` : `<span class="muted small">Start here (no quiz)</span>`}<span class="muted small lockmsg hidden">Pass Quiz ${l.n - 1} to unlock</span></span></div>`;
  }).join("\n");
  const extra = d.quizzes.filter((q) => ["test-1", "test-2", "final-exam"].includes(q.id)).map((q) => {
    const need = q.id === "test-1" ? "quiz-3" : q.id === "test-2" ? "quiz-6" : "test-1,test-2";
    const msg = q.id === "test-1" ? "Pass Quiz 3" : q.id === "test-2" ? "Pass Quiz 6" : "Pass Tests 1 and 2";
    return `<div class="lrow" data-key="${key}" data-q="${q.id}" data-need="${need}"><span class="lv">★</span><span class="lname"><b>${esc(q.title)}</b></span>
<span class="lquiz"><a class="btn small go" href="${quizFile(s.n, d.i, q.id)}">Take it</a><span class="muted small lockmsg hidden">${msg} to unlock</span></span></div>`;
  }).join("\n");
  return `<div class="ladder2"><p class="muted small">You are on <b class="reached" data-key="${key}">Level 1</b>. Read each Level, then pass its quiz with ${PASS_PCT}% or better to unlock the next one.</p>
${rows}
${extra}</div>`;
}

function quizListHtml(s: Study, d: Doc) {
  if (!d.quizzes.length) return "";
  return `<div class="quizgrid">${d.quizzes.map((q) => `<a class="card quizcard" href="${quizFile(s.n, d.i, q.id)}" data-score="${s.n}.${d.i}.${q.id}"><b>${esc(q.title)}</b><span class="muted small">${q.count} questions</span><span class="pill todo">Not taken</span></a>`).join("")}</div>`;
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const write = (name: string, text: string) => fs.writeFileSync(path.join(out, name), text);

write(".nojekyll", "");
write("style.css", css + `
.hidden { display: none !important; }
.brand { white-space: nowrap; }
.reader > * { min-width: 0; }
.prose pre { overflow-x: auto; }
.lrow.locked .lv::after { content: ""; }
.foot .row { flex-wrap: wrap; }
@media (max-width: 700px) {
  .top .row { height: auto; padding: 10px 20px; flex-wrap: wrap; }
  nav { gap: 6px 14px; font-size: 15px; }
}
`);
write("progress.js", fs.readFileSync(path.join(process.cwd(), "scripts", "pages-progress.js"), "utf8"));

// Home
write("index.html", page("Build your house upon the rock", `<div class="wrap">
<section class="hero">
<h1>Build your house upon the rock.</h1>
<p class="muted">Wise Man brings you ${studies.length} King James Version Bible studies (${totalDocs()} lessons) from Thomas Perdana's Sola Scriptura teaching. Read a study, write what God shows you, take the quizzes, and keep track of how far you have come.</p>
<p><a href="${studyFile(newest[0].n)}" class="btn">Start with the newest study</a> <a href="studies.html" class="btn ghost">See all ${studies.length} studies</a></p>
<p class="muted">Lessons finished in this browser: <b id="done-count">0</b> of ${totalDocs()}</p>
<div class="verse">“${MATT}” <span class="muted">Matthew 7:24 (KJV)</span></div>
</section>
<h2>How it works</h2>
<div class="grid g4">${[["📖 Read it", "Every quotation is the KJV, shown exactly as written."], ["✍️ Write it", "Keep your own notes beside each lesson: what it says, what it means, how you will obey it."], ["✅ Test it", "Zero to Hero studies have quizzes, tests and a final exam with the answer key and its verse."], ["🪜 Climb it", `Pass a quiz with ${PASS_PCT}% or better to open the next Level, from 0 to 6.`]].map(([h, p]) => `<div class="card"><b>${h}</b><p class="muted" style="margin:6px 0 0">${p}</p></div>`).join("")}</div>
<h2>Newest studies</h2>
<div class="grid g2">${newest.slice(0, 6).map(studyCard).join("")}</div>
<p style="margin-top:20px"><a href="studies.html">See all ${studies.length} studies →</a></p>
</div>`, "index.html"));

// Studies list with search
write("studies.html", page("Sola Scriptura studies", `<div class="wrap">
<h1>Sola Scriptura studies</h1>
<p class="muted">Each numbered study is one week of Thomas's KJV teaching. Some hold one lesson; some hold several.</p>
<div class="row" style="justify-content:flex-start;margin:16px 0;flex-wrap:wrap">
<input id="q" placeholder="Search by book, verse or topic (for example: John 3, grace, Ephesians)" style="max-width:560px" aria-label="Search studies">
<label style="display:flex;gap:6px;font-weight:500;white-space:nowrap"><input type="checkbox" id="onlyquiz" style="width:auto"> With quizzes</label>
</div>
<p class="muted small" id="count">${studies.length} of ${studies.length} studies</p>
<div class="grid g2" id="list">${newest.map((s) => studyCard(s).replace('class="card lessonrow"',
    `class="card lessonrow" data-search="${esc([String(s.n), s.title, ...s.docs.map((d) => `${d.title} ${d.file}`)].join(" | ").toLowerCase())}" data-quiz="${quizCount(s) ? 1 : 0}"`)).join("")}</div>
</div>`, "studies.html"));

// Study pages, lesson readers and quizzes
for (const s of studies) {
  const k = studies.findIndex((x) => x.n === s.n);
  const prev = studies[k - 1], next = studies[k + 1];
  let lastGroup = "";
  const lessonsHtml = s.docs.map((d) => {
    const head = d.group && d.group !== lastGroup ? `<h3 class="muted">${esc(d.group)}</h3>` : "";
    lastGroup = d.group || lastGroup;
    return `${head}<a href="${lessonFile(s.n, d.i)}" class="card lessonrow" data-doc="${s.n}.${d.i}"><span class="num">${d.i}</span><span style="flex:1;min-width:0"><b class="clip">${esc(d.title)}</b><span class="muted small">${esc(d.file)} · about ${minutes(d.words)} min</span></span></a>`;
  }).join("\n");
  const ladders = s.docs.filter((d) => d.quizzes.length).map((d) =>
    `<h2>${d.levels.length ? "Your ladder: Level 0 to 6" : "Quizzes and tests"}</h2>${ladderHtml(s, d, lessonFile(s.n, d.i))}`).join("");
  write(studyFile(s.n), page(shortTitle(s.title), `<div class="wrap">
<p class="muted" style="margin:0"><a href="studies.html">Studies</a> · Study ${s.n}</p>
<h1>${esc(shortTitle(s.title))}</h1>
<p class="muted">${studyMeta(s)}</p>
<p><a href="${lessonFile(s.n, s.docs[0].i)}" class="btn">Start reading</a></p>
${ladders}
<h2>Lessons in this study</h2>
<div class="grid">${lessonsHtml}</div>
<div class="row" style="margin-top:30px">${prev ? `<a href="${studyFile(prev.n)}">← Study ${prev.n}</a>` : "<span></span>"}${next ? `<a href="${studyFile(next.n)}">Study ${next.n} →</a>` : "<span></span>"}</div>
</div>`, "studies.html"));

  s.docs.forEach((d, j) => {
    const r = renderDoc(s.n, d.i);
    if (!r) return;
    const dp = s.docs[j - 1], dn = s.docs[j + 1];
    const key = `${s.n}.${d.i}`;
    const quizBox = d.quizzes.length ? `<section id="quizzes" class="card" style="margin-bottom:24px"><h3 style="margin-top:0">${d.levels.length ? "Your ladder: Level 0 to 6" : "Quizzes and tests"}</h3>${ladderHtml(s, d, "")}</section>` : "";
    write(lessonFile(s.n, d.i), page(d.title, `<div class="wrap">
<p class="muted" style="margin:0"><a href="studies.html">Studies</a> · <a href="${studyFile(s.n)}">Study ${s.n}</a>${s.docs.length > 1 ? ` · Lesson ${j + 1} of ${s.docs.length}` : ""}</p>
<div class="row" style="align-items:flex-start"><p class="muted small" style="margin:6px 0 0">${esc(d.file)} · about ${minutes(d.words)} min</p>
<button class="btn small finish" data-key="${key}">Mark as finished</button></div>
<div class="reader">
<aside class="toc">${d.quizzes.length ? `<a href="#quizzes"><b>${d.levels.length ? "Your ladder and quizzes" : `Quizzes and tests (${d.quizzes.length})`}</b></a>` : ""}${r.headings.length ? `<b class="muted small">In this lesson</b>` : ""}${r.headings.map((h) => `<a href="#${h.id}">${esc(h.title)}</a>`).join("")}<a href="#my-notes"><b>My notes ↓</b></a></aside>
<article class="prose">
${quizBox}
${r.html}
<hr>
<section id="my-notes"><label>My notes on this lesson<textarea class="note" data-key="${key}" rows="7" placeholder="What does this passage say? What does it mean? How will I obey it this week?"></textarea></label>
<p class="muted small">Notes save as you type, in this browser only. <span class="saved"></span></p>
<p><button class="btn small finish" data-key="${key}">Mark as finished</button></p></section>
</article>
</div>
<div class="row" style="margin-top:30px">${dp ? `<a href="${lessonFile(s.n, dp.i)}">← ${esc(dp.title)}</a>` : `<a href="${studyFile(s.n)}">← Study ${s.n}</a>`}${dn ? `<a href="${lessonFile(s.n, dn.i)}">${esc(dn.title)} →</a>` : `<a href="studies.html">All studies →</a>`}</div>
</div>`, "studies.html"));

    d.quizzes.forEach((qm, qi) => {
      const quiz = getQuiz(s.n, d.i, qm.id);
      if (!quiz) return;
      const need = !d.levels.length ? "" : qm.id === "test-1" ? "quiz-3" : qm.id === "test-2" ? "quiz-6" : qm.id === "final-exam" ? "test-1,test-2"
        : Number(qm.id.split("-")[1]) <= 1 ? "" : `quiz-${Number(qm.id.split("-")[1]) - 1}`;
      const needText = qm.id === "final-exam" ? "Pass Test 1 and Test 2" : need ? `Pass ${esc(d.quizzes.find((x) => x.id === need.split(",")[0])?.title ?? need)}` : "";
      const qp = d.quizzes[qi - 1], qn = d.quizzes[qi + 1];
      write(quizFile(s.n, d.i, qm.id), page(`${quiz.title} · Study ${s.n}`, `<div class="wrap">
<p class="muted" style="margin:0"><a href="studies.html">Studies</a> · <a href="${studyFile(s.n)}">Study ${s.n}</a> · <a href="${lessonFile(s.n, d.i)}#quizzes">${esc(shortTitle(d.title))}</a></p>
<h1>${esc(quiz.title)}</h1>
<p class="muted">${quiz.items.length} questions, one point each. <span class="best"></span></p>
${qm.id === "final-exam" ? `<p class="muted small">Only the numbered questions are scored here. The essays and the teach-back are in the lesson.</p>` : ""}
${d.levels.length && /^quiz-[1-5]$/.test(qm.id) ? `<p class="muted small">Score ${PASS_PCT}% or better to unlock Level ${Number(qm.id.split("-")[1]) + 1}.</p>` : ""}
<div class="card lockcard hidden"><b>🔒 This one is locked.</b><p class="muted">${needText} with ${PASS_PCT}% or better to open it.</p><p><a href="${lessonFile(s.n, d.i)}#quizzes" class="btn small">Back to your ladder</a></p></div>
<div class="prose" style="max-width:860px">
<div class="quiz grid" data-key="${s.n}.${d.i}" data-q="${quiz.id}" data-need="${need}" data-pass="${PASS_PCT}">
<div class="card row quizbar"><span>Marked <b class="marked">0</b> of ${quiz.items.length} · Right so far <b class="right">0</b></span><button class="btn small ghost showall">Show all answers</button></div>
${quiz.items.map((it) => `<div class="card q"><b>${it.n}. </b><span>${inline(it.q)}</span><textarea rows="2" placeholder="Your answer" style="margin-top:8px"></textarea>
<p class="showwrap" style="margin:8px 0 0"><button class="btn small ghost show">Show answer</button></p>
<div class="answer hidden"><span class="muted small">Answer key</span><span>${inline(it.a || "See the lesson.")}</span><div style="margin-top:8px;display:flex;gap:8px"><button class="btn small ghost" data-mark="1">✓ I got it</button><button class="btn small ghost" data-mark="0">↺ Not yet</button></div></div></div>`).join("\n")}
<div class="card result hidden"><b style="font-size:22px"></b><p style="margin:6px 0 0" class="bandtext"></p><p class="muted small">This score measures understanding of the text only. It never measures your faith or your standing with God. Your best score is saved in this browser.</p><p><button class="btn small ghost again">Try again</button></p></div>
</div></div>
<div class="row" style="margin-top:30px">${qp ? `<a href="${quizFile(s.n, d.i, qp.id)}">← ${esc(qp.title)}</a>` : `<a href="${lessonFile(s.n, d.i)}">← Back to the lesson</a>`}${qn ? `<a href="${quizFile(s.n, d.i, qn.id)}">${esc(qn.title)} →</a>` : "<span></span>"}</div>
</div>`, "studies.html"));
    });
  });
}

// My progress (all from this browser)
const titles: Record<string, string> = {};
for (const s of studies) for (const d of s.docs) {
  titles[`${s.n}.${d.i}`] = `Study ${s.n} · ${shortTitle(d.title)}`;
  for (const q of d.quizzes) titles[`${s.n}.${d.i}.${q.id}`] = `${q.title} · Study ${s.n} · ${shortTitle(s.title)}`;
}
write("my.html", page("My progress", `<div class="wrap">
<h1>My progress</h1>
<p class="muted">Everything here is saved in this browser only. Clearing the browser's data clears it.</p>
<div class="grid g3">
<div class="card stat"><b id="m-done">0 of ${totalDocs()}</b><span class="muted">lessons finished</span></div>
<div class="card stat"><b id="m-quiz">0</b><span class="muted">quizzes taken</span></div>
<div class="card stat"><b id="m-notes">0</b><span class="muted">lessons with your notes</span></div>
</div>
<h2>My quiz scores</h2><div class="grid g2" id="m-scores"><p class="muted">No quizzes taken yet.</p></div>
<h2>My notes</h2><div class="grid" id="m-noteslist"><p class="muted">No notes yet. Open any lesson and write what God shows you.</p></div>
<script>window.WM_TITLES = ${JSON.stringify(titles)};</script>
</div>`, "my.html"));

write("404.html", page("Page not found", `<div class="wrap"><h1>That page isn't here.</h1><p><a href="index.html">Go to the home page</a></p></div>`));

const files = fs.readdirSync(out).length;
console.log(`GitHub Pages site written to ${out}: ${studies.length} studies, ${totalDocs()} lessons, ${files} files.`);
