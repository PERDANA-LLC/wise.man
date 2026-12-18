import Link from "next/link";
import { AuthForm } from "../AuthForm";
import { login } from "../actions";

export default function Login() {
  return (
    <div className="wrap">
      <h1>Log in</h1>
      <AuthForm mode="login" action={login} />
      <p className="muted">New here? <Link href="/signup">Create a free account</Link>.</p>
    </div>
  );
}
