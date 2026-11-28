import { Link } from "react-router";

/** Temporary screen for modes still being built. Removed before submission. */
export function Building({ title, track }: { title: string; track: string }) {
  return (
    <section className="card" style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: "flex-start" }}>
      <span className="label">{track}</span>
      <h1 className="h1" style={{ fontSize: "var(--t-2xl)" }}>{title}</h1>
      <p className="lede">This mode is being built right now.</p>
      <Link to="/" className="btn">Back to the campaign</Link>
    </section>
  );
}
