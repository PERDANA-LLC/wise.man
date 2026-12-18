import Link from "next/link";
import { minutes, quizCount, shortTitle, studyWords, type Study } from "@/lib/studies";

export function StudyCard({ study, done = 0 }: { study: Study; done?: number }) {
  const total = study.docs.length;
  return (
    <Link href={`/studies/${study.n}`} className="card lessonrow">
      <span className={`num ${total && done >= total ? "done" : ""}`}>{study.n}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <b className="clip">{shortTitle(study.title)}</b>
        <span className="muted small">
          {total} {total === 1 ? "lesson" : "lessons"} · about {minutes(studyWords(study))} min
          {quizCount(study) > 0 && <> · {quizCount(study)} quizzes</>}
          {done > 0 && <> · <b style={{ color: "var(--good)" }}>{done} of {total} finished</b></>}
        </span>
      </span>
    </Link>
  );
}
