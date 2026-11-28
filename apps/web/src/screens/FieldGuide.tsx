import { useMemo, useState } from "react";
import { useParams, Link } from "react-router";
import { GLOSSARY, byId, type Entry } from "../data/glossary";
import { play } from "../lib/sound";
import "./FieldGuide.css";

const GROUPS: Entry["group"][] = ["Basics", "Detection", "Mitigation", "Correction", "Fault tolerance"];

export function FieldGuide() {
  const { id } = useParams();
  const [q, setQ] = useState("");
  const selected = (id && byId(id)) || GLOSSARY[0];
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? GLOSSARY.filter((e) => e.term.toLowerCase().includes(s) || e.short.toLowerCase().includes(s)) : GLOSSARY;
  }, [q]);

  return (
    <div className="guide">
      <header className="guide-head">
        <span className="label">Field guide</span>
        <h1 className="h1" style={{ fontSize: "var(--t-2xl)" }}>Every term in the game, in one sentence.</h1>
      </header>
      <div className="row">
        <nav className="side card guide-index" aria-label="Terms">
          <label className="visually-hidden" htmlFor="guide-search">Search terms</label>
          <input id="guide-search" className="guide-search" placeholder="Search terms" value={q} onChange={(e) => setQ(e.target.value)} />
          {GROUPS.map((g) => {
            const items = filtered.filter((e) => e.group === g);
            if (!items.length) return null;
            return (
              <div key={g} className="guide-group">
                <span className="label">{g}</span>
                {items.map((e) => (
                  <Link key={e.id} to={`/guide/${e.id}`} className={`guide-link ${e.id === selected.id ? "is-on" : ""}`} onClick={() => play("tap")}>
                    {e.term}
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>
        <article className="grow card guide-entry">
          <span className="label">{selected.group}</span>
          <h2 className="guide-term">{selected.term}</h2>
          <p className="lede">{selected.short}</p>
          {selected.formula && <div className="guide-formula mono">{selected.formula}</div>}
          {selected.related.length > 0 && (
            <div className="guide-related">
              <span className="muted" style={{ fontSize: 13 }}>Related</span>
              <div className="guide-chips">
                {selected.related.map((r) => {
                  const e = byId(r);
                  return e ? (
                    <Link key={r} to={`/guide/${r}`} className="guide-chip" onClick={() => play("tap")}>{e.term}</Link>
                  ) : null;
                })}
              </div>
            </div>
          )}
          <a className="guide-source" href={selected.source.url} target="_blank" rel="noreferrer">
            Read more: {selected.source.label}
          </a>
        </article>
      </div>
    </div>
  );
}
