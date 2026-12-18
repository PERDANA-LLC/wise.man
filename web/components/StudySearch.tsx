"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

type Row = { n: number; title: string; count: number; quizzes: number; mins: number; done: number; titles: string };

export function StudySearch({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [order, setOrder] = useState<"new" | "old">("new");
  const [onlyQuiz, setOnlyQuiz] = useState(false);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    let hit = t ? rows.filter((r) => String(r.n) === t || r.titles.toLowerCase().includes(t)) : rows;
    if (onlyQuiz) hit = hit.filter((r) => r.quizzes > 0);
    return [...hit].sort((a, b) => (order === "new" ? b.n - a.n : a.n - b.n));
  }, [q, order, rows, onlyQuiz]);
  return (
    <>
      <div className="row" style={{ justifyContent: "flex-start", margin: "16px 0" }}>
        <input placeholder="Search by book, verse or topic (for example: John 3, grace, Ephesians)" value={q}
          onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 560 }} aria-label="Search studies" />
        <select value={order} onChange={(e) => setOrder(e.target.value as "new" | "old")} style={{ width: 170 }} aria-label="Order">
          <option value="new">Newest first</option>
          <option value="old">Oldest first</option>
        </select>
        <label className="row" style={{ display: "flex", gap: 6, fontWeight: 500, whiteSpace: "nowrap" }}>
          <input type="checkbox" checked={onlyQuiz} onChange={(e) => setOnlyQuiz(e.target.checked)} style={{ width: "auto" }} /> With quizzes
        </label>
      </div>
      <p className="muted small">{list.length} of {rows.length} studies</p>
      <div className="grid g2">
        {list.map((r) => (
          <Link key={r.n} href={`/studies/${r.n}`} className="card lessonrow">
            <span className={`num ${r.done >= r.count ? "done" : ""}`}>{r.n}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <b className="clip">{r.title}</b>
              <span className="muted small">
                {r.count} {r.count === 1 ? "lesson" : "lessons"} · about {r.mins} min{r.quizzes > 0 && <> · {r.quizzes} quizzes</>}
                {r.done > 0 && <> · <b style={{ color: "var(--good)" }}>{r.done} finished</b></>}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
