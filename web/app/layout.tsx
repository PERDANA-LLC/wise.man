import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { PROV_4_7 } from "@/lib/verses";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: "Wise Man",
  description: "KJV Bible studies from Sola Scriptura: read, take notes and track your progress.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="top">
          <div className="wrap row">
            <Link href="/" className="brand">Wise <span>Man</span></Link>
            <nav>
              <Link href="/studies">Studies</Link>
              <Link href="/pricing">Pricing</Link>
              {user ? (
                <>
                  <Link href="/dashboard" className="btn small">My studies</Link>
                  <form action={logout}><button className="link">Log out</button></form>
                </>
              ) : (
                <>
                  <Link href="/login">Log in</Link>
                  <Link href="/signup" className="btn small">Start free</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <div className="wrap">
            Wise Man · King James Version studies from Sola Scriptura ·{" "}
            <em>“{PROV_4_7.text}”</em> {PROV_4_7.ref} (KJV)
          </div>
        </footer>
      </body>
    </html>
  );
}
