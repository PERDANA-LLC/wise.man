import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { getFinished, getNote, getScores } from "@/lib/db";
import { QuizList } from "@/components/QuizList";
import { Ladder } from "@/components/Ladder";
import { getStudy, minutes, renderDoc } from "@/lib/studies";
import { toggleFinished } from "@/app/actions";
import { NoteBox } from "./NoteBox";

export async function generateMetadata({ params }: { params: Promise<{ n: string; i: string }> }) {
  const { n, i } = await params;
  const d = getStudy(Number(n))?.docs.find((x) => x.i === Number(i));
  return { title: d ? `${d.title} · Wise Man` : "Wise Man" };
}

export default async function Reader({ params }: { params: Promise<{ n: string; i: string }> }) {
  const { n, i } = await params;
  const study = getStudy(Number(n));
  const doc = study?.docs.find((d) => d.i === Number(i));
  if (!study || !doc) notFound();
  const page = renderDoc(study.n, doc.i);
  if (!page) notFound();
  const user = await currentUser();
  const isDone = user ? (await getFinished(user.id)).some((f) => f.study_n === study.n && f.doc_i === doc.i) : false;
  const note = user ? await getNote(user.id, study.n, doc.i) : "";
  const scores = user ? await getScores(user.id) : [];
  const k = study.docs.findIndex((d) => d.i === doc.i);
  const prev = study.docs[k - 1], next = study.docs[k + 1];

  const finishForm = user && (
    <form action={toggleFinished}>
      <input type="hidden" name="n" value={study.n} />
      <input type="hidden" name="i" value={doc.i} />
      <input type="hidden" name="done" value={isDone ? "0" : "1"} />
      <button className={isDone ? "btn ghost small" : "btn small"}>{isDone ? "✓ Finished (undo)" : "Mark as finished"}</button>
    </form>
  );

  return (
    <div className="wrap">
      <p className="muted" style={{ margin: 0 }}>
        <Link href="/studies">Studies</Link> · <Link href={`/studies/${study.n}`}>Study {study.n}</Link>
        {study.docs.length > 1 && <> · Lesson {k + 1} of {study.docs.length}</>}
      </p>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <p className="muted small" style={{ margin: "6px 0 0" }}>{doc.file} · about {minutes(doc.words)} min</p>
        {finishForm}
      </div>

      <div className="reader">
        <aside className="toc">
          {page.headings.length > 0 && <b className="muted small">In this lesson</b>}
          {doc.quizzes.length > 0 && <a href="#quizzes"><b>{doc.levels.length ? "Your ladder and quizzes" : `Quizzes and tests (${doc.quizzes.length})`}</b></a>}
          {page.headings.map((h) => <a key={h.id} href={`#${h.id}`}>{h.title}</a>)}
          <a href="#my-notes"><b>My notes ↓</b></a>
        </aside>
        <article className="prose">
          {doc.quizzes.length > 0 && (
            <section id="quizzes" className="card" style={{ marginBottom: 24 }}>
              <h3 style={{ marginTop: 0 }}>{doc.levels.length ? "Your ladder: Level 0 to 6" : "Quizzes and tests"}</h3>
              {doc.levels.length ? <Ladder n={study.n} doc={doc} scores={scores} readHref="" />
                : <QuizList n={study.n} doc={doc} scores={scores} />}
            </section>
          )}
          <div dangerouslySetInnerHTML={{ __html: page.html }} />
          <hr />
          <section id="my-notes">
            {user ? <NoteBox n={study.n} i={doc.i} body={note} />
              : <p className="banner"><Link href="/signup">Create a free account</Link> to keep notes and mark lessons finished.</p>}
            <div style={{ marginTop: 16 }}>{finishForm}</div>
          </section>
        </article>
      </div>

      <div className="row" style={{ marginTop: 30 }}>
        {prev ? <Link href={`/studies/${study.n}/${prev.i}`}>← {prev.title}</Link> : <Link href={`/studies/${study.n}`}>← Study {study.n}</Link>}
        {next ? <Link href={`/studies/${study.n}/${next.i}`}>{next.title} →</Link> : <Link href="/studies">All studies →</Link>}
      </div>
    </div>
  );
}
