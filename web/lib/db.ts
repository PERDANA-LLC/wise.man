import fs from "node:fs";
import path from "node:path";

// Storage for accounts, sessions, finished studies and notes.
// - DATABASE_URL set (Vercel with Neon, or any Postgres): uses Postgres.
// - Not set (local use on the Mac): Node's built-in SQLite in ./data/wise-man.db.
// SQL is written once with $1, $2 placeholders; SQLite reads them as ?1, ?2.

type Params = (string | number | null)[];
type Driver = { kind: "pg" | "sqlite"; query: <T>(sql: string, params?: Params) => Promise<T[]> };

const tables = (serial: string, ts: string, now: string) => `
  CREATE TABLE IF NOT EXISTS users (
    id ${serial}, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'free', created_at ${ts} NOT NULL DEFAULT ${now});
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at BIGINT NOT NULL);
  CREATE TABLE IF NOT EXISTS finished (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, study_n INTEGER NOT NULL, doc_i INTEGER NOT NULL,
    done_at ${ts} NOT NULL DEFAULT ${now}, PRIMARY KEY (user_id, study_n, doc_i));
  CREATE TABLE IF NOT EXISTS notes (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, study_n INTEGER NOT NULL, doc_i INTEGER NOT NULL,
    body TEXT NOT NULL, updated_at ${ts} NOT NULL DEFAULT ${now}, PRIMARY KEY (user_id, study_n, doc_i));
  CREATE TABLE IF NOT EXISTS quiz_scores (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, study_n INTEGER NOT NULL, doc_i INTEGER NOT NULL,
    quiz_id TEXT NOT NULL, best_score INTEGER NOT NULL, last_score INTEGER NOT NULL, total INTEGER NOT NULL,
    tries INTEGER NOT NULL DEFAULT 1, updated_at ${ts} NOT NULL DEFAULT ${now}, PRIMARY KEY (user_id, study_n, doc_i, quiz_id));`;

const SCHEMA = {
  pg: tables("SERIAL PRIMARY KEY", "TIMESTAMPTZ", "now()"),
  sqlite: "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;" +
    tables("INTEGER PRIMARY KEY AUTOINCREMENT", "TEXT", "(datetime('now'))"),
};

const g = globalThis as unknown as { __wiseManDriver?: Promise<Driver> };

async function makeDriver(): Promise<Driver> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { max: 5, prepare: false, idle_timeout: 20 });
    await sql.unsafe(SCHEMA.pg);
    return { kind: "pg", query: async <T,>(q: string, p: Params = []) => (await sql.unsafe(q, p)) as unknown as T[] };
  }
  const { DatabaseSync } = await import("node:sqlite");
  const dir = process.env.WISEMAN_DATA_DIR || path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  const d = new DatabaseSync(path.join(dir, "wise-man.db"));
  d.exec(SCHEMA.sqlite);
  return {
    kind: "sqlite",
    query: async <T,>(q: string, p: Params = []) => d.prepare(q.replace(/\$(\d+)/g, "?$1")).all(...p) as unknown as T[],
  };
}

const driver = () => (g.__wiseManDriver ??= makeDriver());
async function q<T>(sql: string, params?: Params) {
  return (await driver()).query<T>(sql, params);
}

export type User = { id: number; email: string; name: string; plan: string };
export type Finished = { study_n: number; doc_i: number; done_at: string };
export type Note = { study_n: number; doc_i: number; body: string; updated_at: string };

export async function findLogin(email: string) {
  return (await q<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = $1", [email]))[0];
}

export async function createUser(email: string, name: string, hash: string) {
  const rows = await q<{ id: number }>("INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id", [email, name, hash]);
  return Number(rows[0].id);
}

export async function createSession(token: string, userId: number, expiresAt: number) {
  await q("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)", [token, userId, expiresAt]);
}

export async function deleteSession(token: string) {
  await q("DELETE FROM sessions WHERE token = $1", [token]);
}

export async function sessionUser(token: string): Promise<User | null> {
  const row = (await q<User & { expires_at: number | string }>(`
    SELECT u.id, u.email, u.name, u.plan, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = $1`, [token]))[0];
  if (!row || Number(row.expires_at) < Date.now()) return null;
  return { id: Number(row.id), email: row.email, name: row.name, plan: row.plan };
}

export async function getFinished(userId: number): Promise<Finished[]> {
  const rows = await q<Finished>("SELECT study_n, doc_i, done_at FROM finished WHERE user_id = $1 ORDER BY done_at DESC", [userId]);
  return rows.map((r) => ({ study_n: Number(r.study_n), doc_i: Number(r.doc_i), done_at: String(r.done_at) }));
}

export async function setFinished(userId: number, n: number, i: number, done: boolean) {
  if (done) await q("INSERT INTO finished (user_id, study_n, doc_i) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [userId, n, i]);
  else await q("DELETE FROM finished WHERE user_id = $1 AND study_n = $2 AND doc_i = $3", [userId, n, i]);
}

export async function getNotes(userId: number): Promise<Note[]> {
  const rows = await q<Note>("SELECT study_n, doc_i, body, updated_at FROM notes WHERE user_id = $1 ORDER BY updated_at DESC", [userId]);
  return rows.map((r) => ({ study_n: Number(r.study_n), doc_i: Number(r.doc_i), body: r.body, updated_at: String(r.updated_at) }));
}

export async function getNote(userId: number, n: number, i: number) {
  return (await q<{ body: string }>("SELECT body FROM notes WHERE user_id = $1 AND study_n = $2 AND doc_i = $3", [userId, n, i]))[0]?.body ?? "";
}

export async function saveNote(userId: number, n: number, i: number, body: string) {
  if (!body.trim()) {
    await q("DELETE FROM notes WHERE user_id = $1 AND study_n = $2 AND doc_i = $3", [userId, n, i]);
    return;
  }
  const now = (await driver()).kind === "pg" ? "now()" : "datetime('now')";
  await q(`INSERT INTO notes (user_id, study_n, doc_i, body) VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id, study_n, doc_i) DO UPDATE SET body = excluded.body, updated_at = ${now}`, [userId, n, i, body]);
}

export type Score = { study_n: number; doc_i: number; quiz_id: string; best_score: number; last_score: number; total: number; tries: number; updated_at: string };

export async function getScores(userId: number): Promise<Score[]> {
  const rows = await q<Score>(`SELECT study_n, doc_i, quiz_id, best_score, last_score, total, tries, updated_at
    FROM quiz_scores WHERE user_id = $1 ORDER BY updated_at DESC`, [userId]);
  return rows.map((r) => ({ ...r, study_n: Number(r.study_n), doc_i: Number(r.doc_i), best_score: Number(r.best_score),
    last_score: Number(r.last_score), total: Number(r.total), tries: Number(r.tries), updated_at: String(r.updated_at) }));
}

export async function saveScore(userId: number, n: number, i: number, quizId: string, score: number, total: number) {
  const pg = (await driver()).kind === "pg";
  await q(`INSERT INTO quiz_scores (user_id, study_n, doc_i, quiz_id, best_score, last_score, total) VALUES ($1, $2, $3, $4, $5, $5, $6)
    ON CONFLICT (user_id, study_n, doc_i, quiz_id) DO UPDATE SET
      best_score = ${pg ? "GREATEST" : "MAX"}(quiz_scores.best_score, excluded.best_score), last_score = excluded.last_score,
      total = excluded.total, tries = quiz_scores.tries + 1, updated_at = ${pg ? "now()" : "datetime('now')"}`,
    [userId, n, i, quizId, score, total]);
}
