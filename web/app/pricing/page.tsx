import Link from "next/link";

export const metadata = { title: "Pricing · Wise Man" };

const plans = [
  { name: "Free", price: "$0", items: ["Every study and lesson", "Mark lessons finished", "Notes on every lesson"] },
  { name: "Plus (idea)", price: "to be decided", items: ["Printable workbooks", "Reading plans and reminders", "Download your notes"] },
  { name: "Church or class (idea)", price: "to be decided", items: ["Leader dashboard", "Group progress", "Teacher editions"] },
];

export default function Pricing() {
  return (
    <div className="wrap">
      <h1>Pricing</h1>
      <p className="banner">Beta: everything is free while Wise Man is being built. Paid plans below are ideas, not on sale.</p>
      <div className="grid g3" style={{ marginTop: 20 }}>
        {plans.map((p) => (
          <div key={p.name} className="card price">
            <h3 style={{ marginTop: 0 }}>{p.name}</h3>
            <b>{p.price}</b>
            <ul>{p.items.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        ))}
      </div>
      <p style={{ marginTop: 20 }}><Link href="/signup" className="btn">Start free</Link></p>
    </div>
  );
}
