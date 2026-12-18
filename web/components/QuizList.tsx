import Link from "next/link";
import type { Doc } from "@/lib/studies";
import type { Score } from "@/lib/db";

export function QuizList({ n, doc, scores }: { n: number; doc: Doc; scores: Score[] }) {
  if (!doc.quizzes.length) return null;
  return (
    <div className="quizgrid">
      {doc.quizzes.map((q) => {
        const s = scores.find((x) => x.study_n === n && x.doc_i === doc.i && x.quiz_id === q.id);
        const pct = s ? Math.round((s.best_score / s.total) * 100) : null;
        return (
          <Link key={q.id} href={`/studies/${n}/${doc.i}/quiz/${q.id}`} className="card quizcard">
            <b>{q.title}</b>
            <span className="muted small">{q.count} questions</span>
            {s ? <span className={`pill ${pct! >= 90 ? "ok" : ""}`}>Best {s.best_score}/{s.total} ({pct}%)</span>
              : <span className="pill todo">Not taken</span>}
          </Link>
        );
      })}
    </div>
  );
}
