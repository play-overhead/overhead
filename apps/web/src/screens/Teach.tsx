import { useState } from "react";
import { Link } from "react-router";
import hw from "../data/hardware_loom.json";
import { play } from "../lib/sound";
import { saveProgress } from "../lib/progress";
import "./Teach.css";

const OUTCOMES = [
  { k: "Tell detection, mitigation and correction apart", where: "P0, then every mode's ledger", how: "Each fix spends a different currency: detection discards shots, mitigation multiplies them, correction spends qubits and time." },
  { k: "Explain stabilizers, syndromes and decoding", where: "P1, P3, Check Loom, Lattice", how: "Students build checks by hand, decode surface code syndromes, and race MWPM and Union-Find." },
  { k: "See why fault tolerance is hard", where: "Threshold lab, Loom 1.3, Lattice 3.2", how: "Below threshold, bigger codes win; above it, they lose. T gates break Pauli checks and need magic states." },
  { k: "Judge a mitigation method by bias and cost", where: "P2, Bias Bench 2.1 to 2.4", how: "ZNE fit bias, PEC sampling overhead γ², shaded lightcones, PNA truncation, twirling." },
  { k: "Connect the game to real hardware", where: "Loom 1.4", how: `Measured on ${hw.backend}: the noise model was optimistic, and checks still raised fidelity.` },
];

const PLAN = [
  ["0 to 5 min", "Primer P0 together on a projector. Ask: which currency would you spend first?"],
  ["5 to 15 min", "Pairs play P1 and Check Loom 1.1 and 1.2. Discuss: why do most checks make things worse?"],
  ["15 to 25 min", "P2 and Bias Bench 2.1 and 2.2. Discuss: what is the difference between bias and error bar?"],
  ["25 to 35 min", "P3 and Lattice 3.1. Then the threshold lab, all together."],
  ["35 to 45 min", "Loom 1.4 on real hardware. Debrief: where would you spend a fixed budget, and why?"],
];

const VISIT = [
  { to: "/learn/p0", t: "Noise is a tax", d: "2 min" },
  { to: "/play/loom/1", t: "Thread one check", d: "2 min" },
  { to: "/play/bench/1", t: "Extrapolate to zero noise", d: "2 min" },
  { to: "/play/lattice/1", t: "Pair the lights", d: "2 min" },
  { to: "/play/lattice/lab", t: "When do more qubits help?", d: "1 min" },
  { to: "/play/loom/hw", t: "On a real quantum computer", d: "1 min" },
];

const REPRO = [
  ["Pauli propagation and checks", "packages/core, verified against Qiskit on 200 random circuits", "npm test"],
  ["MWPM and Union-Find decoders", "packages/core, MWPM matches PyMatching on 540 syndromes", "npm test"],
  ["Check Loom fidelities", "Qiskit Aer density matrix, frame sampler within 0.001", "python -m overhead_sim.aer_loom"],
  ["Threshold lab", "Stim and PyMatching, plus Overhead's Union-Find", "python -m overhead_sim.threshold"],
  ["Bias Bench", "Exact density matrices, qiskit-addon-slc and qiskit-addon-pna", "python -m overhead_sim.bench"],
  ["Hardware level", `qiskit-paulice and SamplerV2 on ${hw.backend}, job ${hw.jobId}`, "python -m overhead_sim.hardware_loom"],
];

export function Teach() {
  const [reset, setReset] = useState(false);
  return (
    <div className="teach">
      <header className="teach-head">
        <span className="label">For teachers and lab visits</span>
        <h1 className="h1" style={{ fontSize: "var(--t-2xl)" }}>A 45 minute lab on why quantum computers need error correction.</h1>
        <p className="lede">No installs, no accounts. Works on a phone, a laptop or a lab kiosk, online or offline. Every number in the game can be reproduced from the open source code.</p>
      </header>

      <section className="card teach-visit" aria-labelledby="visit-title">
        <div className="teach-visit-head">
          <div>
            <span className="label">QCAT visitor path</span>
            <h2 id="visit-title" className="h2">Ten minutes, six stops</h2>
          </div>
          <button className="btn" onClick={() => { saveProgress({ completed: {}, ledger: { shots: 0, depth: 0, qubits: 0 } }); setReset(true); play("tap"); }}>
            {reset ? "Device reset for the next visitor" : "Reset this device for a new visitor"}
          </button>
        </div>
        <ol className="visit-list">
          {VISIT.map((v, i) => (
            <li key={v.to}>
              <Link to={v.to} onClick={() => play("tap")}>
                <span className="mono visit-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="visit-t">{v.t}</span>
                <span className="mono muted small">{v.d}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="teach-grid">
        <div className="card">
          <span className="label">What students learn</span>
          <ul className="outcomes">
            {OUTCOMES.map((o) => (
              <li key={o.k}>
                <span className="o-k">{o.k}</span>
                <span className="o-how">{o.how}</span>
                <span className="mono small muted">{o.where}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <span className="label">Suggested session plan</span>
          <ol className="plan">
            {PLAN.map(([t, d]) => (
              <li key={t}><span className="mono plan-t">{t}</span><span>{d}</span></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="card">
        <span className="label">Reproduce every number</span>
        <div style={{ overflowX: "auto" }}>
          <table className="aer-table repro">
            <thead><tr><th scope="col">What</th><th scope="col">How it is computed and checked</th><th scope="col">Command</th></tr></thead>
            <tbody>
              {REPRO.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td className="mono">{c}</td></tr>)}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
