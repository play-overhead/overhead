import { useMemo } from "react";
import { Link } from "react-router";
import { loadProgress } from "../../lib/progress";
import { play } from "../../lib/sound";
import "./Learn.css";

const PRIMERS = [
  { id: "p0", code: "P0", t: "Noise is a tax", b: "Why noisy answers are wrong, and the three currencies you can pay to fix them.", before: "Start here" },
  { id: "p1", code: "P1", t: "Paulis and parity", b: "X, Y and Z errors, how gates rewrite them, and checks that compare without looking.", before: "Before the Check Loom" },
  { id: "p2", code: "P2", t: "Averages, not answers", b: "Shots, expectation values, bias versus precision, and the shot bill of mitigation.", before: "Before the Bias Bench" },
  { id: "p3", code: "P3", t: "Stabilizers and syndromes", b: "A repetition code, then a real distance 3 surface code you can break by hand.", before: "Before the Lattice" },
];

export function LearnIndex() {
  const progress = useMemo(loadProgress, []);
  return (
    <div className="learn-index">
      <header style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <span className="label">Learn</span>
        <h1 className="h1" style={{ fontSize: "var(--t-2xl)" }}>Four primers. Two minutes each. Then play.</h1>
        <p className="lede">Every idea in the game is taught here first, by doing, not by reading.</p>
      </header>
      <div className="primer-list">
        {PRIMERS.map((p) => {
          const done = !!progress.completed[`learn-${p.id}`];
          return (
            <Link key={p.id} to={`/learn/${p.id}`} className="primer-card" onClick={() => play("tap")}>
              <span className="mono small muted">{p.code} · {p.before}</span>
              <span className="t">{p.t}</span>
              <span className="b">{p.b}</span>
              <span className={`s ${done ? "ok" : ""}`}>{done ? "Done" : "About 2 minutes"}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
