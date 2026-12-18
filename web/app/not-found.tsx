import Link from "next/link";
export default function NotFound() {
  return <div className="wrap"><h1>Not found</h1><p><Link href="/studies">Back to the studies</Link></p></div>;
}
