import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getFinished, getScores } from "@/lib/db";
import { QuizList } from "@/components/QuizList";
import { Ladder } from "@/components/Ladder";
import { getStudies, getStudy, minutes, shortTitle, studyWords } from "@/lib/studies";

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }) {
  const s = getStudy(Number((await params).n));
  return { title: s ? `${shortTitle(s.title)} · Wise Man` : "Wise Man" };
}

export default async function StudyPage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const study = getStudy(Number(n));
  if (!study) notFound();
  const user = await currentUser();
  const done = new Set(user ? (await getFinished(user.id)).filter((f) => f.study_n === study.n).map((f) => f.doc_i) : []);
  const scores = user ? await getScores(user.id) : [];
  const all = getStudies();
  const k = all.findIndex((s) => s.n === study.n);
  const prev = all[k - 1], next = all[k + 1];
  const first = study.docs.find((d) => !done.has(d.i)) ?? study.docs[0];
  let lastGroup = "";

  return (
    <div className="wrap">
      <p className="muted" style={{ margin: 0 }}><Link href="/studies">Studies</Link> · Study {study.n}</p>
      <h1>{shortTitle(study.title)}</h1>
      <p className="muted">{study.docs.length} {study.docs.length === 1 ? "lesson" : "lessons"} · about {minutes(studyWords(study))} min of reading
        {user && <> · {done.size} finished</>}</p>
      <p><Link href={`/studies/${study.n}/${first.i}`} className="btn">{done.size ? "Keep reading" : "Start reading"}</Link></p>
      {!user && <p className="banner"><Link href="/signup">Create a free account</Link> to mark lessons finished and keep notes.</p>}

      {study.docs.filter((d) => d.quizzes.length).map((d) => (
        <div key={`q${d.i}`}>
          <h2>{d.levels.length ? "Your ladder: Level 0 to 6" : "Quizzes and tests"}</h2>
          {d.levels.length ? <Ladder n={study.n} doc={d} scores={scores} readHref={`/studies/${study.n}/${d.i}`} />
            : <QuizList n={study.n} doc={d} scores={scores} />}
        </div>
      ))}

      <h2>Lessons in this study</h2>
      <div className="grid">
        {study.docs.map((d) => {
          const head = d.group && d.group !== lastGroup ? <h3 key={`g${d.i}`} className="muted">{d.group}</h3> : null;
          lastGroup = d.group || lastGroup;
          return (
            <div key={d.i}>
              {head}
              <Link href={`/studies/${study.n}/${d.i}`} className="card lessonrow">
                <span className={`num ${done.has(d.i) ? "done" : ""}`}>{done.has(d.i) ? "✓" : d.i}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b className="clip">{d.title}</b>
                  <span className="muted small">{d.file} · about {minutes(d.words)} min</span>
                </span>
              </Link>
            </div>
          );
        })}
      </div>

      <div className="row" style={{ marginTop: 30 }}>
        {prev ? <Link href={`/studies/${prev.n}`}>← Study {prev.n}</Link> : <span />}
        {next ? <Link href={`/studies/${next.n}`}>Study {next.n} →</Link> : <span />}
      </div>
    </div>
  );
}
