import Link from "next/link";
import { getStudies, totalDocs } from "@/lib/studies";
import { StudyCard } from "@/components/StudyCard";
import { MATT_7_24 } from "@/lib/verses";

export default function Home() {
  const studies = getStudies();
  const newest = [...studies].sort((a, b) => b.n - a.n).slice(0, 6);
  return (
    <div className="wrap">
      <section className="hero">
        <h1>Build your house upon the rock.</h1>
        <p>Wise Man brings you {studies.length} King James Version Bible studies ({totalDocs()} lessons) from Thomas Perdana&apos;s
          Sola Scriptura teaching. Read a study, write what God shows you, and keep track of how far you have come.</p>
        <p className="verse">“{MATT_7_24.text}” {MATT_7_24.ref} (KJV)</p>
        <p><Link href="/signup" className="btn">Start free</Link> <Link href="/studies" className="btn ghost">Browse the studies</Link></p>
      </section>

      <h2>How it works</h2>
      <div className="grid g3">
        <div className="card"><b>1. Pick a study</b><p className="muted">Search by book, verse or topic, or start with the newest.</p></div>
        <div className="card"><b>2. Read and write</b><p className="muted">Every quotation is the KJV. Keep your own notes beside each lesson.</p></div>
        <div className="card"><b>3. Test yourself</b><p className="muted">Zero to Hero studies have scored quizzes, tests and a final exam, with the answer key and its verse.</p></div>
      </div>

      <h2>Newest studies</h2>
      <div className="grid g2">{newest.map((s) => <StudyCard key={s.n} study={s} />)}</div>
      <p style={{ marginTop: 20 }}><Link href="/studies">See all {studies.length} studies →</Link></p>
    </div>
  );
}
