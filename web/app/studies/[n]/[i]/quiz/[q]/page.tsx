import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getScores } from "@/lib/db";
import { getQuiz, getStudy, inline, ladder, PASS_PCT, shortTitle } from "@/lib/studies";
import { QuizRunner } from "./QuizRunner";

type P = { params: Promise<{ n: string; i: string; q: string }> };

export async function generateMetadata({ params }: P) {
  const { n, i, q } = await params;
  const quiz = getQuiz(Number(n), Number(i), q);
  return { title: quiz ? `${quiz.title} · Study ${n} · Wise Man` : "Wise Man" };
}

export default async function QuizPage({ params }: P) {
  const { n, i, q } = await params;
  const study = getStudy(Number(n));
  const doc = study?.docs.find((d) => d.i === Number(i));
  const quiz = study && doc ? getQuiz(study.n, doc.i, q) : null;
  if (!study || !doc || !quiz) notFound();
  const user = await currentUser();
  const mine = user ? (await getScores(user.id)).filter((s) => s.study_n === study.n && s.doc_i === doc.i) : [];
  const best = mine.find((s) => s.quiz_id === quiz.id);
  const L = doc.levels.length ? ladder(doc, mine) : null;
  const locked = L ? !L.open(quiz.id) : false;
  const need = quiz.id === "test-1" ? "quiz-3" : quiz.id === "test-2" ? "quiz-6" : quiz.id === "final-exam" ? "test-1"
    : `quiz-${Number(quiz.id.split("-")[1]) - 1}`;
  const needTitle = doc.quizzes.find((x) => x.id === need)?.title ?? need;
  const k = doc.quizzes.findIndex((x) => x.id === quiz.id);
  const prev = doc.quizzes[k - 1], next = doc.quizzes[k + 1];
  const items = quiz.items.map((it) => ({ n: it.n, q: inline(it.q), a: inline(it.a) }));

  return (
    <div className="wrap">
      <p className="muted" style={{ margin: 0 }}>
        <Link href="/studies">Studies</Link> · <Link href={`/studies/${study.n}`}>Study {study.n}</Link> ·{" "}
        <Link href={`/studies/${study.n}/${doc.i}#quizzes`}>{shortTitle(doc.title)}</Link>
      </p>
      <h1>{quiz.title}</h1>
      <p className="muted">{quiz.items.length} questions, one point each.{" "}
        {best ? <>Your best: <b>{best.best_score} of {best.total}</b> ({best.tries} {best.tries === 1 ? "try" : "tries"}).</> : null}</p>
      {quiz.id === "final-exam" && <p className="muted small">Only the numbered questions are scored here. The essays and the teach-back are in the lesson.</p>}
      {!user && <p className="banner"><Link href="/signup">Create a free account</Link> to save your scores.</p>}
      {L && !locked && quiz.id.startsWith("quiz-") && quiz.id !== "quiz-6" && (
        <p className="muted small">Score {PASS_PCT}% or better to unlock Level {Number(quiz.id.split("-")[1]) + 1}.</p>)}
      {locked ? (
        <div className="card">
          <b>🔒 This one is locked.</b>
          <p className="muted">{quiz.id === "final-exam" ? "Pass Test 1 and Test 2" : `Pass ${needTitle}`} with {PASS_PCT}% or better to open it.
            {!user && " Create a free account so your passed quizzes are remembered."}</p>
          <p><Link href={`/studies/${study.n}/${doc.i}#quizzes`} className="btn small">Back to your ladder</Link></p>
        </div>
      ) : (
        <div className="prose" style={{ maxWidth: 860 }}>
          <QuizRunner n={study.n} i={doc.i} quizId={quiz.id} items={items} loggedIn={!!user} />
        </div>
      )}
      <div className="row" style={{ marginTop: 30 }}>
        {prev ? <Link href={`/studies/${study.n}/${doc.i}/quiz/${prev.id}`}>← {prev.title}</Link> : <Link href={`/studies/${study.n}/${doc.i}`}>← Back to the lesson</Link>}
        {next ? <Link href={`/studies/${study.n}/${doc.i}/quiz/${next.id}`}>{next.title} →</Link> : <span />}
      </div>
    </div>
  );
}
