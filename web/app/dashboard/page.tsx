import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getFinished, getNotes, getScores } from "@/lib/db";
import { getStudies, getStudy, shortTitle, totalDocs } from "@/lib/studies";
import { StudyCard } from "@/components/StudyCard";

export const metadata = { title: "My studies · Wise Man" };

export default async function Dashboard() {
  const user = await requireUser();
  const [finished, notes, scores] = await Promise.all([getFinished(user.id), getNotes(user.id), getScores(user.id)]);
  const avg = scores.length ? Math.round(scores.reduce((a, s) => a + s.best_score / s.total, 0) / scores.length * 100) : 0;
  const studies = getStudies();
  const doneIn = (n: number) => finished.filter((f) => f.study_n === n).length;
  const started = studies.filter((s) => doneIn(s.n) > 0);
  const complete = started.filter((s) => doneIn(s.n) >= s.docs.length);
  const inProgress = started.filter((s) => doneIn(s.n) < s.docs.length);
  const last = finished[0] ? getStudy(finished[0].study_n) : undefined;
  const upNext = inProgress[0] ?? (last ? studies.find((s) => s.n > last.n && !doneIn(s.n)) : [...studies].reverse()[0]);
  const titleOf = (n: number, i: number) => getStudy(n)?.docs.find((d) => d.i === i)?.title ?? `Lesson ${i}`;

  return (
    <div className="wrap">
      <h1>Hi, {user.name.split(" ")[0]}</h1>
      <div className="grid g4">
        <div className="card stat"><b>{scores.length}</b><span className="muted">quizzes taken{scores.length ? ` · average best ${avg}%` : ""}</span></div>
        <div className="card stat"><b>{finished.length} of {totalDocs()}</b><span className="muted">lessons finished</span></div>
        <div className="card stat"><b>{complete.length} of {studies.length}</b><span className="muted">studies complete</span></div>
        <div className="card stat"><b>{notes.length}</b><span className="muted">lessons with your notes</span></div>
      </div>

      {upNext && (<><h2>Up next</h2><StudyCard study={upNext} done={doneIn(upNext.n)} /></>)}

      {inProgress.length > 0 && (<>
        <h2>Studies you have started</h2>
        <div className="grid g2">{inProgress.map((s) => <StudyCard key={s.n} study={s} done={doneIn(s.n)} />)}</div>
      </>)}

      {scores.length > 0 && (<>
        <h2>My quiz scores</h2>
        <div className="grid g2">
          {scores.slice(0, 12).map((x) => {
            const st = getStudy(x.study_n);
            const qt = st?.docs.find((d) => d.i === x.doc_i)?.quizzes.find((z) => z.id === x.quiz_id)?.title ?? x.quiz_id;
            return (
              <Link key={`${x.study_n}-${x.doc_i}-${x.quiz_id}`} href={`/studies/${x.study_n}/${x.doc_i}/quiz/${x.quiz_id}`} className="card lessonrow">
                <span className={`num ${x.best_score / x.total >= 0.9 ? "done" : ""}`}>{Math.round((x.best_score / x.total) * 100)}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b className="clip">{qt}: {x.best_score} of {x.total}</b>
                  <span className="muted small">Study {x.study_n} · {st ? shortTitle(st.title) : ""} · {x.tries} {x.tries === 1 ? "try" : "tries"}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </>)}

      <h2>My notes</h2>
      {notes.length === 0 ? <p className="muted">No notes yet. Open any lesson and write what God shows you.</p> : (
        <div className="grid">
          {notes.slice(0, 20).map((x) => (
            <Link key={`${x.study_n}-${x.doc_i}`} href={`/studies/${x.study_n}/${x.doc_i}#my-notes`} className="card">
              <span className="muted small">Study {x.study_n} · {titleOf(x.study_n, x.doc_i)}</span>
              <p style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>{x.body.length > 280 ? x.body.slice(0, 280) + "…" : x.body}</p>
            </Link>
          ))}
        </div>
      )}

      {complete.length > 0 && (<>
        <h2>Studies complete</h2>
        <div className="grid g2">{complete.map((s) => <StudyCard key={s.n} study={s} done={doneIn(s.n)} />)}</div>
      </>)}
    </div>
  );
}
