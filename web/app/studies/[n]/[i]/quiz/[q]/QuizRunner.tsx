"use client";
import { useEffect, useRef, useState } from "react";
import { finishQuiz } from "@/app/actions";

type Item = { n: number; q: string; a: string };
const bandOf = (score: number, total: number) => {
  const p = total ? (score / total) * 100 : 0;
  return p >= 90 ? "Strong grasp." : p >= 75 ? "Good: review the missed questions." : p >= 60 ? "Review the Level again." : "Re-read the Level with a partner.";
};

// Like the Wise AI quizzes: write an answer, show the key, mark yourself honestly.
export function QuizRunner({ n, i, quizId, items, loggedIn }: { n: number; i: number; quizId: string; items: Item[]; loggedIn: boolean }) {
  const [shown, setShown] = useState<Set<number>>(new Set());
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState<boolean | null>(null);
  const [round, setRound] = useState(0);
  const score = Object.values(marks).filter(Boolean).length;
  const marked = Object.keys(marks).length;
  const allMarked = items.length > 0 && marked === items.length;
  const lastSaved = useRef<number | null>(null);

  useEffect(() => {
    if (!allMarked || lastSaved.current === score) return;
    lastSaved.current = score;
    finishQuiz(n, i, quizId, score).then((r) => setSaved(r.saved));
  }, [allMarked, score, n, i, quizId]);

  const mark = (k: number, right: boolean) => setMarks((m) => ({ ...m, [k]: right }));
  const reset = () => { setShown(new Set()); setMarks({}); setSaved(null); lastSaved.current = null; setRound((r) => r + 1); window.scrollTo(0, 0); };

  return (
    <div className="grid" key={round}>
      <div className="card row quizbar">
        <span>Marked <b>{marked}</b> of {items.length} · Right so far <b>{score}</b></span>
        <button className="btn small ghost" onClick={() => setShown(new Set(items.map((_, k) => k)))}>Show all answers</button>
      </div>
      {items.map((it, k) => (
        <div key={k} className={`card ${marks[k] === true ? "right" : marks[k] === false ? "wrong" : ""}`}>
          <b>{it.n}. </b><span dangerouslySetInnerHTML={{ __html: it.q }} />
          <textarea rows={2} placeholder="Your answer" style={{ marginTop: 8 }} />
          {shown.has(k) ? (
            <div className="answer">
              <span className="muted small">Answer key</span>
              <span dangerouslySetInnerHTML={{ __html: it.a || "See the lesson." }} />
              <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                <button className={`btn small ${marks[k] === true ? "" : "ghost"}`} onClick={() => mark(k, true)}>✓ I got it</button>
                <button className={`btn small ${marks[k] === false ? "" : "ghost"}`} onClick={() => mark(k, false)}>↺ Not yet</button>
              </div>
            </div>
          ) : (
            <p style={{ margin: "8px 0 0" }}><button className="btn small ghost" onClick={() => setShown((s) => new Set(s).add(k))}>Show answer</button></p>
          )}
        </div>
      ))}
      {allMarked ? (
        <div className="card">
          <b style={{ fontSize: 22 }}>{score === items.length ? "⭐ " : ""}You got {score} of {items.length} ({Math.round((score / items.length) * 100)}%).</b>
          <p style={{ margin: "6px 0 0" }}>{bandOf(score, items.length)}</p>
          <p className="muted small">This score measures understanding of the text only. It never measures your faith or your standing with God.
            {saved === true && " Your score is saved."}{!loggedIn && " Log in to save your scores."}</p>
          <p><button className="btn small ghost" onClick={reset}>Try again</button></p>
        </div>
      ) : (
        <p className="muted">Mark every question to see your score{loggedIn ? " and save it" : ""}.</p>
      )}
    </div>
  );
}
