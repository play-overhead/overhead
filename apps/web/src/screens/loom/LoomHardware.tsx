import { useState } from "react";
import { Link } from "react-router";
import hw from "../../data/hardware_loom.json";
import { LOOM_LEVELS } from "../../levels/loom";
import { BackIcon } from "../../components/Icons";
import { Term } from "../../components/Term";
import { play } from "../../lib/sound";
import { recordLevel } from "../../lib/progress";
import "./Loom.css";
import "../lattice/Lattice.css";

type Row = { checks: number; fidelity: number; stderr: number; acceptance: number };
const isReal = hw.mode === "hardware";

export function LoomHardware() {
  const measured = hw.measured as Row[];
  const predicted = hw.predicted as Row[];
  const [bet, setBet] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hover, setHover] = useState<{ r: Row; kind: string; x: number; y: number } | null>(null);
  const best = measured.reduce((a, r) => (r.fidelity > a.fidelity ? r : a), measured[0]);

  const reveal = () => {
    setRevealed(true);
    const close = bet !== null && Math.abs(measured[bet].fidelity - best.fidelity) <= best.stderr;
    play(close ? "success" : "valid");
    recordLevel("loom-hw", close ? 3 : 1, { shots: hw.shots * hw.stabilizers * measured.length, depth: hw.depth, qubits: hw.n + hw.ancillas.length });
  };

  // chart
  const W = 620, H = 300, L = 56, R = 110, T = 20, B = 46;
  const fs = [...measured, ...predicted].flatMap((r) => [r.fidelity - r.stderr, r.fidelity + r.stderr]);
  const y0 = Math.floor(Math.min(...fs) * 100) / 100 - 0.01, y1 = Math.ceil(Math.max(...fs) * 100) / 100 + 0.005;
  const m = measured.length - 1;
  const sx = (k: number) => L + (k / m) * (W - L - R);
  const sy = (v: number) => T + ((y1 - v) / (y1 - y0)) * (H - T - B);
  const ticks = Array.from({ length: 5 }, (_, i) => y0 + ((y1 - y0) * i) / 4);
  const series = [
    { kind: "predicted", rows: predicted, color: "var(--muted)", dash: "6 5", label: "Paulice model" },
    { kind: "measured", rows: measured, color: "var(--accent)", dash: "", label: isReal ? hw.backend : "simulated device" },
  ];

  return (
    <div className="loom">
      <header className="level-head">
        <Link to="/play/loom/3" className="icon-btn" aria-label="Back to the Check Loom" onClick={() => play("tap")}><BackIcon /></Link>
        <div className="level-title">
          <span className="label">Check Loom · Level 1.4</span>
          <h1>On a real quantum computer</h1>
        </div>
        <nav className="level-steps" aria-label="Levels">
          {LOOM_LEVELS.map((l, i) => <Link key={l.id} to={`/play/loom/${i + 1}`} onClick={() => play("tap")}>{l.number}</Link>)}
          <Link to="/play/loom/hw" aria-current="step">1.4</Link>
        </nav>
        <span className={`hw-badge ${isReal ? "real" : ""}`}>{isReal ? `Measured on ${hw.backend} · ${hw.date.slice(0, 10)}` : "Rehearsal: simulated IBM Fez"}</span>
      </header>
      <p className="level-intro">
        We gave qiskit-paulice a {hw.n} qubit Clifford circuit on a chain of real qubits ({hw.layout.join(", ")}) and asked for 0 to {m} checks.
        Each version ran {hw.stabilizers} times, once per sampled stabilizer, with {hw.shots.toLocaleString("en-US")} shots each. More checks catch more errors, but every check adds gates and throws shots away.
      </p>

      <div className="row">
        <section className="grow card loom-stage">
          {!revealed ? (
            <>
              <span className="loom-goal">Place your bet: how many checks give the best fidelity on the device?</span>
              <div className="rack-row" role="radiogroup" aria-label="Number of checks">
                {measured.map((r) => (
                  <button key={r.checks} role="radio" aria-checked={bet === r.checks} className={`mod mono ${bet === r.checks ? "on" : ""}`} style={{ minWidth: 64 }} onClick={() => { setBet(r.checks); play("place"); }}>
                    {r.checks}
                  </button>
                ))}
              </div>
              <div className="try">
                The model below predicts fidelity from the device's published error rates. Hardware has its own ideas: crosstalk, drift, leakage. Bet, then reveal.
              </div>
              <button className="btn btn-primary btn-lg" style={{ alignSelf: "flex-start" }} disabled={bet === null} onClick={reveal}>Reveal the data</button>
            </>
          ) : (
            <>
              <span className="loom-goal">State fidelity after post-selection, against the number of checks</span>
              <div style={{ position: "relative" }}>
                <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="Fidelity against number of checks, measured and predicted" onMouseLeave={() => setHover(null)}>
                  {ticks.map((v) => (
                    <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--line)" /><text x={L - 8} y={sy(v) + 4} textAnchor="end" fontSize="11" className="mono" fill="var(--muted)">{v.toFixed(3)}</text></g>
                  ))}
                  {measured.map((r) => <text key={r.checks} x={sx(r.checks)} y={H - B + 18} textAnchor="middle" fontSize="11" className="mono" fill="var(--muted)">{r.checks}</text>)}
                  <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--muted)">number of checks</text>
                  {bet !== null && <rect x={sx(bet) - 14} y={T} width={28} height={H - T - B} rx={6} fill="var(--accent-soft)" />}
                  {series.map((s) => (
                    <g key={s.kind}>
                      <polyline points={s.rows.map((r) => `${sx(r.checks)},${sy(r.fidelity)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} />
                      {s.rows.map((r) => (
                        <g key={r.checks}>
                          <line x1={sx(r.checks)} x2={sx(r.checks)} y1={sy(r.fidelity + r.stderr)} y2={sy(r.fidelity - r.stderr)} stroke={s.color} strokeWidth="1.5" />
                          <circle cx={sx(r.checks)} cy={sy(r.fidelity)} r="5" fill={s.color} stroke="var(--surface)" strokeWidth="2" />
                          <circle cx={sx(r.checks)} cy={sy(r.fidelity)} r="13" fill="transparent" onMouseEnter={() => setHover({ r, kind: s.label, x: sx(r.checks), y: sy(r.fidelity) })} />
                        </g>
                      ))}
                      <text x={W - R + 10} y={sy(s.rows[s.rows.length - 1].fidelity) + 4} fontSize="12" fill="var(--ink)">{s.label}</text>
                    </g>
                  ))}
                </svg>
                {hover && (
                  <div className="chart-tip" style={{ left: `${(hover.x / W) * 100}%`, top: `${(hover.y / H) * 100}%` }}>
                    <span className="mono">{hover.kind} · {hover.r.checks} checks</span>
                    <span className="mono">F = {hover.r.fidelity.toFixed(3)} ± {hover.r.stderr.toFixed(3)} · kept {(hover.r.acceptance * 100).toFixed(1)}%</span>
                  </div>
                )}
              </div>
              <div className="chart-legend">
                <span><span className="lg" style={{ background: "var(--accent)" }} />{isReal ? `Measured on ${hw.backend}` : "Measured on the simulated device"}</span>
                <span><span className="lg" style={{ background: "var(--muted)" }} />Predicted by Paulice's noise model</span>
              </div>
              <span className="label" style={{ marginTop: 6 }}>Shots kept after post-selection</span>
              <div className="accept-bars">
                {measured.map((r) => (
                  <div key={r.checks} className="accept-col">
                    <span className="mono small">{(r.acceptance * 100).toFixed(1)}%</span>
                    <div className="accept-track"><div style={{ height: `${r.acceptance * 100}%` }} /></div>
                    <span className="mono small muted">{r.checks}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <aside className="side loom-side">
          <div className="card readout">
            <span className="label">Result</span>
            {revealed ? (
              <>
                <div className="stats">
                  <div className="stat"><span className="v mono">{measured[0].fidelity.toFixed(3)}</span><span className="k">no checks</span></div>
                  <div className="stat"><span className="v mono">{best.fidelity.toFixed(3)}</span><span className="k">best, {best.checks} checks</span></div>
                  <div className="stat"><span className="v mono">{(best.acceptance * 100).toFixed(0)}%</span><span className="k">shots kept at best</span></div>
                </div>
                {isReal && (
                  <p className="hw-insight">
                    The model predicted {predicted[0].fidelity.toFixed(3)} without checks; the device gave {measured[0].fidelity.toFixed(3)}.
                    Checks still paid off: +{(best.fidelity - measured[0].fidelity).toFixed(3)} fidelity for {(100 * (1 - best.acceptance)).toFixed(0)}% of shots discarded.
                    Real hardware is noisier than its published error rates, which is exactly why detection helps.
                  </p>
                )}
                <div className={`verdict ${bet !== null && Math.abs(measured[bet].fidelity - best.fidelity) <= best.stderr ? "ok" : "bad"}`}>
                  {bet !== null && Math.abs(measured[bet].fidelity - best.fidelity) <= best.stderr
                    ? `Good call. ${bet} checks is within one standard error of the best.`
                    : `The device preferred ${best.checks} checks. Your pick, ${bet}, scored ${measured[bet ?? 0].fidelity.toFixed(3)}.`}
                </div>
              </>
            ) : (
              <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>Fidelity is estimated from {hw.stabilizers} randomly sampled <Term id="stabilizer">stabilizers</Term> of the ideal output state.</p>
            )}
          </div>
          <div className="card computed">
            <span className="label">How this is computed</span>
            <p>
              qiskit-paulice chose check positions ({hw.checkTargets.length} target qubits, ancillas {hw.ancillas.join(", ")}). Circuits ran with Qiskit Runtime SamplerV2{isReal ? `, job ${hw.jobId}` : " on Aer with the FakeFez noise model"}.
              F = 1/2ⁿ + (1 − 1/2ⁿ) times the mean of ⟨s⟩ over sampled stabilizers, after post-selecting on the checks.
            </p>
            <div className="computed-terms"><Term id="spacetime-check" chip /><Term id="post-selection" chip /></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
