import { currentUser } from "@/lib/auth";
import { getFinished } from "@/lib/db";
import { getStudies, minutes, quizCount, shortTitle, studyWords } from "@/lib/studies";
import { StudySearch } from "@/components/StudySearch";

export const metadata = { title: "Studies · Wise Man" };

export default async function Studies() {
  const user = await currentUser();
  const finished = user ? await getFinished(user.id) : [];
  const rows = getStudies().map((s) => ({
    n: s.n, title: shortTitle(s.title), count: s.docs.length, quizzes: quizCount(s), mins: minutes(studyWords(s)),
    done: finished.filter((f) => f.study_n === s.n).length,
    titles: [s.title, ...s.docs.map((d) => `${d.title} ${d.file}`)].join(" | "),
  }));
  return (
    <div className="wrap">
      <h1>Sola Scriptura studies</h1>
      <p className="muted">Each numbered study is one week of Thomas&apos;s KJV teaching. Some hold one lesson; some hold several.</p>
      <StudySearch rows={rows} />
    </div>
  );
}
