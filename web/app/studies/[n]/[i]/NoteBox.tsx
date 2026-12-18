"use client";
import { useActionState } from "react";
import { saveMyNote, type FormState } from "@/app/actions";

export function NoteBox({ n, i, body }: { n: number; i: number; body: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMyNote, {});
  return (
    <form action={action} className="stack" style={{ maxWidth: "none" }}>
      <input type="hidden" name="n" value={n} />
      <input type="hidden" name="i" value={i} />
      <label>My notes on this lesson
        <textarea name="body" rows={7} defaultValue={body}
          placeholder="What does this passage say? What does it mean? How will I obey it this week?" />
      </label>
      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="btn small" disabled={pending}>{pending ? "Saving…" : "Save notes"}</button>
        {state.saved && <span className="muted">Saved.</span>}
        {state.error && <span className="error">{state.error}</span>}
      </div>
    </form>
  );
}
