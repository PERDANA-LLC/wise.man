import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

// Lessons are Thomas's Sola Scriptura KJV studies (Projects/sola.scriptura), exported
// into ./content by scripts/copy-content.mjs: content/studies.json lists them and
// content/studies/<n>/<i>.md holds each document. Text is shown exactly as written.

export type QuizMeta = { id: string; title: string; count: number; keyed: number };
export type Level = { n: number; name: string; slug: string };
export type Doc = { i: number; file: string; group: string; title: string; words: number; quizzes: QuizMeta[]; levels: Level[] };
export type QuizItem = { n: number; q: string; a: string };
export type Quiz = { id: string; title: string; items: QuizItem[] };
export type Study = { n: number; title: string; docs: Doc[] };
export type Heading = { id: string; title: string };

export const contentDir = () => process.env.WISEMAN_CONTENT_DIR || path.join(process.cwd(), "content");

let cache: { at: number; studies: Study[] } | null = null;

export function getStudies(): Study[] {
  if (cache && Date.now() - cache.at < 5000) return cache.studies;
  let studies: Study[] = [];
  try {
    studies = JSON.parse(fs.readFileSync(path.join(contentDir(), "studies.json"), "utf8")).studies;
  } catch {
    studies = [];
  }
  cache = { at: Date.now(), studies };
  return studies;
}

export const getStudy = (n: number) => getStudies().find((s) => s.n === n);
export const totalDocs = () => getStudies().reduce((a, s) => a + s.docs.length, 0);
// Shorter titles for lists: drops the "KJV Zero to Hero:" prefix and the guide/workbook tail.
export const shortTitle = (t: string) =>
  t.replace(/^KJV Zero to Hero:\s*/i, "").replace(/\.?\s*(A\s+)?Student and Teacher Guide.*$/i, "").trim() || t;

export const minutes = (words: number) => Math.max(1, Math.round(words / 200));
export const studyWords = (s: Study) => s.docs.reduce((a, d) => a + d.words, 0);

const slug = (s: string) =>
  s.replace(/<[^>]+>/g, "").toLowerCase().replace(/&[a-z#0-9]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "part";

// Renders one document and lists its ## headings for the side menu.
export function renderDoc(n: number, i: number): { html: string; headings: Heading[] } | null {
  let text: string;
  try {
    text = fs.readFileSync(path.join(contentDir(), "studies", String(n), `${i}.md`), "utf8");
  } catch {
    return null;
  }
  let html = marked.parse(text, { async: false }) as string;
  const headings: Heading[] = [];
  const used = new Set<string>();
  let firstH1 = true;
  html = html.replace(/<h([1-3])>([\s\S]*?)<\/h\1>/g, (_m, lv: string, inner: string) => {
    let id = slug(inner);
    for (let k = 2; used.has(id); k++) id = `${slug(inner)}-${k}`;
    used.add(id);
    // Side menu: ## headings, and # headings after the title (some packs use # for Parts and Levels).
    if (lv === "2" || (lv === "1" && !firstH1))
      headings.push({ id, title: inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'") });
    if (lv === "1") firstH1 = false;
    return `<h${lv} id="${id}">${inner}</h${lv}>`;
  });
  // Links to other .md files point at local copies that are not part of the app.
  html = html.replace(/href="(?!https?:|#|mailto:)[^"]*"/g, 'href="#"')
    .replace(/<a href="http/g, '<a target="_blank" rel="noopener" href="http');
  return { html, headings };
}

// Quizzes, tests and the final exam of a Zero to Hero pack, each question with its
// answer from the pack's own key (exported by ../tools/export_studies.py).
export function getQuiz(n: number, i: number, id: string): Quiz | null {
  try {
    const all: Quiz[] = JSON.parse(fs.readFileSync(path.join(contentDir(), "studies", String(n), `${i}.quiz.json`), "utf8"));
    return all.find((q) => q.id === id) ?? null;
  } catch {
    return null;
  }
}

export const inline = (t: string) =>
  t.split("\n").map((l) => marked.parseInline(l, { async: false }) as string).join("<br>");

export const quizCount = (s: Study) => s.docs.reduce((a, d) => a + d.quizzes.length, 0);

// Score bands printed in the packs' answer keys.
export function band(score: number, total: number) {
  const p = total ? (score / total) * 100 : 0;
  if (p >= 90) return "Strong grasp.";
  if (p >= 75) return "Good: review the missed questions.";
  if (p >= 60) return "Review the Level again.";
  return "Re-read the Level with a partner.";
}

// The Level 0 to 6 ladder of a Zero to Hero pack. Level 0 and Level 1 are open;
// passing Quiz N (PASS_PCT or better) unlocks Level N+1. Test 1 opens after Quiz 3,
// Test 2 after Quiz 6, and the Final Exam after both tests.
export const PASS_PCT = 75;
type Best = { quiz_id: string; best_score: number; total: number };
export function ladder(doc: Doc, scores: Best[]) {
  const best = (id: string) => scores.find((s) => s.quiz_id === id);
  const passed = (id: string) => { const b = best(id); return !!b && b.best_score * 100 >= PASS_PCT * b.total; };
  const has = (id: string) => doc.quizzes.some((q) => q.id === id);
  const open = (id: string): boolean => {
    const m = id.match(/^quiz-(\d+)$/);
    if (m) return Number(m[1]) <= 1 || passed(`quiz-${Number(m[1]) - 1}`);
    if (id === "test-1") return passed("quiz-3");
    if (id === "test-2") return passed("quiz-6");
    if (id === "final-exam") return passed("test-1") && passed("test-2");
    return true;
  };
  const levels = doc.levels.map((l) => {
    const quizId = `quiz-${l.n}`;
    return { ...l, quizId: has(quizId) ? quizId : null, open: l.n <= 1 || passed(`quiz-${l.n - 1}`),
      best: best(quizId), passed: passed(quizId) };
  });
  const reached = Math.max(0, ...levels.filter((l) => l.open).map((l) => l.n));
  const extra = ["test-1", "test-2", "final-exam"].filter(has).map((id) => ({
    id, title: doc.quizzes.find((q) => q.id === id)!.title, open: open(id), best: best(id), passed: passed(id),
    needs: id === "test-1" ? "Pass Quiz 3" : id === "test-2" ? "Pass Quiz 6" : "Pass Tests 1 and 2" }));
  return { levels, extra, reached, open, passed };
}
