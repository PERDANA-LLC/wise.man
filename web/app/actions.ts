"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkPassword, currentUser, endSession, hashPassword, startSession } from "@/lib/auth";
import { createUser, findLogin, saveNote, saveScore, setFinished } from "@/lib/db";
import { getQuiz, getStudy } from "@/lib/studies";

export type FormState = { error?: string; saved?: boolean };

export async function signup(_prev: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") || "").trim();
  const email = String(form.get("email") || "").trim().toLowerCase();
  const password = String(form.get("password") || "");
  if (!name || !email.includes("@")) return { error: "Please enter your name and a real email address." };
  if (password.length < 8) return { error: "Your password needs at least 8 characters." };
  if (await findLogin(email)) return { error: "That email already has an account. Please log in." };
  await startSession(await createUser(email, name, hashPassword(password)));
  redirect("/dashboard");
}

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") || "").trim().toLowerCase();
  const row = await findLogin(email);
  if (!row || !checkPassword(String(form.get("password") || ""), row.password_hash))
    return { error: "That email and password do not match." };
  await startSession(Number(row.id));
  redirect("/dashboard");
}

export async function logout() {
  await endSession();
  redirect("/");
}

function target(form: FormData) {
  const n = Number(form.get("n")), i = Number(form.get("i"));
  const s = getStudy(n);
  return s && s.docs.some((d) => d.i === i) ? { n, i } : null;
}

export async function toggleFinished(form: FormData) {
  const user = await currentUser();
  if (!user) redirect("/login");
  const t = target(form);
  if (!t) return;
  await setFinished(user.id, t.n, t.i, form.get("done") === "1");
  revalidatePath(`/studies/${t.n}`, "layout");
  revalidatePath("/dashboard");
}

export async function saveMyNote(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await currentUser();
  if (!user) return { error: "Log in to save notes." };
  const t = target(form);
  if (!t) return { error: "That study was not found." };
  await saveNote(user.id, t.n, t.i, String(form.get("body") || "").slice(0, 20000));
  revalidatePath("/dashboard");
  return { saved: true };
}

export async function finishQuiz(n: number, i: number, quizId: string, score: number) {
  const user = await currentUser();
  if (!user) return { saved: false };
  const quiz = getQuiz(n, i, quizId);
  if (!quiz) return { saved: false };
  const total = quiz.items.length;
  await saveScore(user.id, n, i, quizId, Math.max(0, Math.min(Math.round(score), total)), total);
  revalidatePath("/dashboard");
  revalidatePath(`/studies/${n}`, "layout");
  return { saved: true };
}
