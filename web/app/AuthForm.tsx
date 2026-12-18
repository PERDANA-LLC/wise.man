"use client";
import { useActionState } from "react";
import type { FormState } from "./actions";

export function AuthForm({ mode, action }: { mode: "login" | "signup"; action: (s: FormState, f: FormData) => Promise<FormState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="stack">
      {mode === "signup" && <label>Your name<input name="name" required autoComplete="name" /></label>}
      <label>Email<input name="email" type="email" required autoComplete="email" /></label>
      <label>Password<input name="password" type="password" required minLength={mode === "signup" ? 8 : undefined}
        autoComplete={mode === "signup" ? "new-password" : "current-password"} /></label>
      {state.error && <p className="error">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Please wait…" : mode === "signup" ? "Create my free account" : "Log in"}</button>
    </form>
  );
}
