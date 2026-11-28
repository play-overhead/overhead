import { useMemo } from "react";
import { Link } from "react-router";
import { MODES, SPECTRUM, WORTH_KNOWING } from "../data/campaign";
import { ModeGlyph } from "../components/ModeGlyph";
import { Mark } from "../components/Logo";
import { completedIn, formatCount, loadProgress } from "../lib/progress";
import { play } from "../lib/sound";
import "./Home.css";

export function Home() {
  const progress = useMemo(loadProgress, []);
  const fact = useMemo(() => WORTH_KNOWING[Math.floor(Math.random() * WORTH_KNOWING.length)], []);
  const started = Object.keys(progress.completed).length > 0;

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <span className="label">A game about the cost of correct answers</span>
          <h1 className="h1">Every right answer from a noisy quantum computer has a price.</h1>
          <p className="lede">
            Detection, mitigation and correction all fight noise. They just pay in different currencies. Learn which,
            and spend wisely.
          </p>
          <div className="hero-actions">
            <Link to="/learn/p0" className="btn btn-ink btn-lg" onClick={() => play("tap")}>
              Start with a 2 minute primer
            </Link>
            <a href="#campaign" className="btn btn-lg" onClick={() => play("tap")}>
              Pick a mode
            </a>
          </div>
        </div>

        <aside className="ledger-card card-invert" aria-label="Your ledger">
          <div className="ledger-head">
            <span className="label ledger-label">Your ledger</span>
            <span className="label ledger-label">{started ? "This device" : "Empty"}</span>
          </div>
          <div className="ledger-tiles">
            <div className="ledger-tile">
              <span className="dot" style={{ background: "var(--shots-on-invert)" }} />
              <span className="mono ledger-value">{formatCount(progress.ledger.shots)}</span>
              <span className="ledger-unit">Shots</span>
            </div>
            <div className="ledger-tile">
              <span className="dot" style={{ background: "var(--time-on-invert)" }} />
              <span className="mono ledger-value">{formatCount(progress.ledger.depth)}</span>
              <span className="ledger-unit">Layers of depth</span>
            </div>
            <div className="ledger-tile">
              <span className="dot" style={{ background: "var(--qubits-on-invert)" }} />
              <span className="mono ledger-value">{formatCount(progress.ledger.qubits)}</span>
              <span className="ledger-unit">Qubits</span>
            </div>
          </div>
          {!started && (
            <p className="ledger-empty">Every level spends from these three. Play one and watch them move.</p>
          )}
          <div className="ledger-fact">
            <Mark size={26} barColor="var(--accent-on-invert)" />
            <div>
              <span className="label ledger-label">One thing worth knowing</span>
              <p>{fact}</p>
            </div>
          </div>
        </aside>
      </section>

      <section id="campaign" className="campaign" aria-labelledby="campaign-title">
        <div className="campaign-head">
          <h2 id="campaign-title" className="h2">The campaign</h2>
          <span className="mono muted" style={{ fontSize: 12 }}>4 primers, 10 levels and a lab · about 45 minutes</span>
        </div>
        <div className="mode-grid">
          {MODES.map((m) => {
            const done = completedIn(progress, m.id);
            const inProgress = done > 0 && done < m.levels;
            return (
              <Link
                key={m.id}
                to={m.locked ? "#" : m.route}
                className={`mode-card ${m.locked ? "is-locked" : ""} ${inProgress ? "is-active" : ""}`}
                aria-disabled={m.locked || undefined}
                onClick={(e) => {
                  if (m.locked) {
                    e.preventDefault();
                    play("invalid");
                  } else play("tap");
                }}
              >
                <span className="mono mode-index">
                  {m.index} · {m.track}
                </span>
                <ModeGlyph id={m.id} />
                <span className="mode-title">{m.title}</span>
                <span className="mode-blurb">{m.blurb}</span>
                <span className="mono mode-status">
                  {m.locked ? "Coming after the hackathon" : done === 0 ? `${m.levels} levels` : done >= m.levels ? "Complete" : `${done} of ${m.levels} done`}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="spectrum" aria-label="Where these methods sit">
        <span className="label">The spectrum</span>
        <ol className="spectrum-list">
          {SPECTRUM.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <span className="spectrum-credit muted">Built with Qiskit, qiskit-paulice, PNA, SLC, Stim and PyMatching</span>
      </section>
    </div>
  );
}
