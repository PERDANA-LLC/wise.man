import Link from "next/link";
import { AuthForm } from "../AuthForm";
import { signup } from "../actions";

export default function Signup() {
  return (
    <div className="wrap">
      <h1>Start free</h1>
      <p className="muted">Save your notes and keep track of the lessons you finish.</p>
      <AuthForm mode="signup" action={signup} />
      <p className="muted">Have an account? <Link href="/login">Log in</Link>.</p>
    </div>
  );
}
