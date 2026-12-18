import Link from "next/link";
import { ladder, PASS_PCT, type Doc } from "@/lib/studies";
import type { Score } from "@/lib/db";

const pct = (b?: { best_score: number; total: number }) => (b ? Math.round((b.best_score / b.total) * 100) : 0);

// The Level 0 to 6 ladder for one Zero to Hero pack.
export function Ladder({ n, doc, scores, readHref }: { n: number; doc: Doc; scores: Score[]; readHref: string }) {
  const mine = scores.filter((s) => s.study_n === n && s.doc_i === doc.i);
  const L = ladder(doc, mine);
  return (
    <div className="ladder2">
      <p className="muted small">You are on <b>Level {L.reached}</b>. Read each Level, then pass its quiz with {PASS_PCT}% or better to unlock the next one.</p>
      {L.levels.map((l) => (
        <div key={l.n} className={`lrow ${l.open ? "" : "locked"} ${l.passed ? "passed" : ""}`}>
          <span className="lv">{l.passed ? "✓" : l.open ? l.n : "🔒"}</span>
          <span className="lname">
            <b>Level {l.n}. {l.name}</b>
            <Link href={`${readHref}#${l.slug}`} className="small">Read this Level</Link>
          </span>
          <span className="lquiz">
            {!l.quizId ? <span className="muted small">Start here (no quiz)</span>
              : l.open ? (
                <Link href={`/studies/${n}/${doc.i}/quiz/${l.quizId}`} className={`btn small ${l.passed ? "ghost" : ""}`}>
                  {l.best ? `Quiz ${l.n}: best ${pct(l.best)}%` : `Take Quiz ${l.n}`}
                </Link>
              ) : <span className="muted small">Pass Quiz {l.n - 1} to unlock</span>}
          </span>
        </div>
      ))}
      {L.extra.map((t) => (
        <div key={t.id} className={`lrow ${t.open ? "" : "locked"} ${t.passed ? "passed" : ""}`}>
          <span className="lv">{t.passed ? "✓" : t.open ? "★" : "🔒"}</span>
          <span className="lname"><b>{t.title}</b></span>
          <span className="lquiz">
            {t.open ? (
              <Link href={`/studies/${n}/${doc.i}/quiz/${t.id}`} className={`btn small ${t.passed ? "ghost" : ""}`}>
                {t.best ? `Best ${pct(t.best)}%` : "Take it"}
              </Link>
            ) : <span className="muted small">{t.needs} to unlock</span>}
          </span>
        </div>
      ))}
    </div>
  );
}
