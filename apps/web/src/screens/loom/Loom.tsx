import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  type CheckSpec, type PauliChar, type SampleResult, addChecks, depth, identity, propagate, sample, set, tCount,
} from "@overhead/core";
import { LOOM_LEVELS, payloadCircuit, type LoomLevel } from "../../levels/loom";
import { LoomBoard, type ThreadView } from "./LoomBoard";
import { BackIcon } from "../../components/Icons";
import { Term } from "../../components/Term";
import { BigNumber } from "../../components/BigNumber";
import { Debrief } from "../../components/Debrief";
import { play } from "../../lib/sound";
import { recordLevel } from "../../lib/progress";
import aer from "../../data/aer_loom.json";
import "./Loom.css";

interface Placed {
  q: number;
  P: Exclude<PauliChar, "I">;
  start: number;
  end: number;
}

type Outcome = { plain: SampleResult; checked: SampleResult; medal: 0 | 1 | 2 | 3; passed: boolean };

const T_INDEX = (lvl: LoomLevel) => lvl.ops.findIndex((g) => g.kind === "T" || g.kind === "Tdg");

function specOf(lvl: LoomLevel, c: Placed, i: number): CheckSpec {
  const n = lvl.dataQubits + lvl.ancillaBudget;
  const p = identity(n);
  set(p, c.q, c.P);
  return { ancilla: lvl.dataQubits + i, start: c.start, end: c.end, pauli: p };
}

/** Remount per level so no state from one level ever reaches another. */
export function Loom() {
  const { level } = useParams();
  return <LoomLevel key={level ?? "1"} />;
}

function LoomLevel() {
  const { level: levelParam } = useParams();
  const nav = useNavigate();
  const idx = Math.max(0, LOOM_LEVELS.findIndex((l) => l.id === `loom-${levelParam ?? "1"}`));
  const lvl = LOOM_LEVELS[idx];
  const payload = useMemo(() => payloadCircuit(lvl), [lvl]);
  const n = payload.n;

  const [brush, setBrush] = useState<Exclude<PauliChar, "I">>("Z");
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [draft, setDraft] = useState<{ q: number; start: number } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "warn" | "info"; text: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState(0);
  const [showDebrief, setShowDebrief] = useState(false);

  useEffect(() => {
    setPlaced([]);
    setDraft(null);
    setOutcome(null);
    setMessage(null);
    setRuns(0);
    setShowDebrief(false);
  }, [lvl.id]);

  const threads: ThreadView[] = useMemo(() => {
    const out: ThreadView[] = placed.map((c, i) => {
      const spec = specOf(lvl, c, i);
      const r = propagate(payload, spec.pauli, c.start, c.end);
      const zOnly = c.P === "Z";
      return {
        start: c.start,
        end: c.end,
        startPauli: spec.pauli,
        trace: r.trace,
        snagAt: null,
        open: c.start === 0 && zOnly,
        ancillaRow: i,
      };
    });
    if (draft) {
      const p = identity(n);
      set(p, draft.q, brush);
      const r = propagate(payload, p, draft.start, payload.ops.length);
      out.push({
        start: draft.start,
        end: null,
        startPauli: p,
        trace: r.trace,
        snagAt: !r.ok && r.reason === "non-clifford" ? r.at : null,
        open: false,
        ancillaRow: placed.length,
        draft: true,
      });
    }
    return out;
  }, [placed, draft, brush, lvl, payload, n]);

  const draftSnag = draft ? threads[threads.length - 1].snagAt : null;

  const built = useMemo(() => {
    try {
      return addChecks(payload, placed.map((c, i) => specOf(lvl, c, i)));
    } catch {
      return null;
    }
  }, [payload, placed, lvl]);

  const ancillasLeft = lvl.ancillaBudget - placed.length;
  const extraGates = built ? built.checks.reduce((s, c) => s + c.gates, 0) : 0;

  function openAt(q: number, slot: number) {
    if (ancillasLeft <= 0) {
      play("invalid");
      setMessage({ tone: "warn", text: "No ancillas left. Remove a check to place a new one." });
      return;
    }
    play("place");
    setDraft({ q, start: slot });
    setOutcome(null);
    setMessage({ tone: "info", text: `Thread opened with ${brush} on q${q}. Pick a later moment to close it.` });
  }

  function closeAt(slot: number) {
    if (!draft) return;
    if (draftSnag !== null && slot > draftSnag) {
      play("invalid");
      setMessage({ tone: "warn", text: "The thread snagged on a T gate. Close the check before the T, or start a Z thread instead." });
      return;
    }
    if (slot - draft.start < 1) return;
    const next: Placed = { q: draft.q, P: brush, start: draft.start, end: slot };
    try {
      addChecks(payload, [...placed, next].map((c, i) => specOf(lvl, c, i)));
    } catch {
      play("invalid");
      setMessage({ tone: "warn", text: "This check would cross another check's ancilla in a way that breaks both. Try a different window." });
      return;
    }
    play("valid");
    setPlaced([...placed, next]);
    setDraft(null);
    setHover(null);
    setMessage({ tone: "ok", text: "Valid check. With no errors, its ancilla always reads the same value." });
  }

  function removeCheck(i: number) {
    play("tap");
    setPlaced(placed.filter((_, k) => k !== i));
    setOutcome(null);
  }

  function run() {
    if (!built || running) return;
    play("tap");
    setRunning(true);
    const seed = 100 + runs * 7919;
    setTimeout(() => {
      const data = Array.from({ length: lvl.dataQubits }, (_, q) => q);
      const ancillas = placed.map((_, i) => lvl.dataQubits + i);
      // The frame sampler is exact for Clifford circuits only. T gates commute with every placed
      // check's thread on that qubit (we only allow I or Z there), so we sample the Clifford part.
      const clifford = <C extends { ops: typeof payload.ops }>(c: C): C => ({ ...c, ops: c.ops.filter((g) => g.kind !== "T" && g.kind !== "Tdg") });
      const plain = sample(clifford(payload), { data, ancillas: [], noise: lvl.noise, shots: lvl.shots, seed: seed + 1 });
      const checked = sample(clifford(built.circuit), { data, ancillas, noise: lvl.noise, shots: lvl.shots, seed });
      let passed = false;
      let medal: 0 | 1 | 2 | 3 = 0;
      if (lvl.target) {
        const f = checked.fidelityKept;
        medal = f >= lvl.target.gold ? 3 : f >= lvl.target.silver ? 2 : f >= lvl.target.pass ? 1 : 0;
        passed = medal > 0;
      } else if (lvl.structural === "any-valid") {
        passed = placed.some((c) => c.end - c.start >= 2);
        medal = passed ? 3 : 0;
      } else if (lvl.structural === "cross-t") {
        const t = T_INDEX(lvl);
        passed = placed.some((c) => c.start <= t && c.end > t);
        medal = passed ? 3 : 0;
      }
      setOutcome({ plain, checked, medal, passed });
      setRuns((r) => r + 1);
      setRunning(false);
      if (checked.shots - checked.kept > 0) play("discard");
      if (passed) {
        play("success");
        recordLevel(lvl.id, medal, { shots: lvl.shots, depth: depth(built.circuit), qubits: payload.n - ancillasLeft });
        setTimeout(() => setShowDebrief(true), 700);
      } else {
        setTimeout(() => play(placed.length ? "tap" : "invalid"), 250);
        if (lvl.structural === "cross-t") setMessage({ tone: "warn", text: "Your checks all stop before the T gate. Find one whose thread passes it." });
        if (lvl.structural === "any-valid") setMessage({ tone: "warn", text: "Place a check that spans at least two gates first." });
      }
    }, 280);
  }

  const next = LOOM_LEVELS[idx + 1];

  return (
    <div className="loom">
      <header className="level-head">
        <Link to="/" className="icon-btn" aria-label="Back to the campaign" onClick={() => play("tap")}>
          <BackIcon />
        </Link>
        <div className="level-title">
          <span className="label">Check Loom · Level {lvl.number}</span>
          <h1>{lvl.title}</h1>
        </div>
        <nav className="level-steps" aria-label="Levels">
          {LOOM_LEVELS.map((l, i) => (
            <Link key={l.id} to={`/play/loom/${i + 1}`} aria-current={i === idx ? "step" : undefined} onClick={() => play("tap")}>
              {l.number}
            </Link>
          ))}
          <Link to="/play/loom/hw" onClick={() => play("tap")}>1.4</Link>
        </nav>
        <div className="level-ledger">
          <span className="chip"><span className="dot" style={{ background: "var(--qubits)" }} />Qubits {lvl.dataQubits} + {placed.length}</span>
          <span className="chip"><span className="dot" style={{ background: "var(--time)" }} />Depth {depth(payload)}{extraGates ? ` + ${extraGates} gates` : ""}</span>
          <span className="chip"><span className="dot" style={{ background: "var(--shots)" }} />Shots {lvl.shots.toLocaleString("en-US")}</span>
        </div>
      </header>

      <p className="level-intro">{lvl.intro}</p>

      <div className="row">
        <section className="grow card loom-stage">
          <div className="loom-toolbar">
            <span className="loom-goal">{lvl.goal}</span>
            <div className="loom-brush" role="radiogroup" aria-label="Pauli to open the next check with">
              {(["X", "Y", "Z"] as const).map((P) => (
                <button key={P} role="radio" aria-checked={brush === P} className={`brush brush-${P}`} onClick={() => { setBrush(P); play("tap"); }}>
                  {P}
                </button>
              ))}
            </div>
          </div>

          <span className="loom-scroll-hint">Swipe the circuit sideways to see all of it.</span>
          <div className="loom-scroll">
            <LoomBoard
              ops={lvl.ops}
              dataQubits={lvl.dataQubits}
              ancillaRows={lvl.ancillaBudget}
              threads={threads}
              mode={draft ? "drafting" : "idle"}
              draftStart={draft?.start ?? null}
              hoverSlot={hover}
              onSlot={openAt}
              onClose={closeAt}
              onHover={setHover}
            />
          </div>

          <div className={`loom-message tone-${message?.tone ?? "info"}`} aria-live="polite">
            <span>
              {message?.text ??
                (draft
                  ? "Pick a later moment to close the check."
                  : `Pick a Pauli above, then tap a dot on a wire to open a check. ${ancillasLeft} ${ancillasLeft === 1 ? "ancilla" : "ancillas"} left.`)}
            </span>
            {draft && (
              <button className="btn" onClick={() => { setDraft(null); setMessage(null); play("tap"); }}>Cancel</button>
            )}
          </div>

          {placed.length > 0 && (
            <ul className="loom-checks" aria-label="Placed checks">
              {built?.checks.map((c, i) => (
                <li key={i}>
                  <span className="mono">a{i}</span>
                  <span className="mono loom-check-label">{c.label.replace(/I/g, "·")}</span>
                  {c.openOnInput && <span className="tag">opens on input</span>}
                  <span className="muted">{c.gates} gates</span>
                  <button className="link-btn" onClick={() => removeCheck(i)}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="side loom-side">
          <div className="card readout">
            <div className="readout-head">
              <span className="label">Readout</span>
              <span className="label">{lvl.target ? `Goal ${lvl.target.pass.toFixed(3)}` : "Goal: structural"}</span>
            </div>
            <div className="readout-main">
              <span className="muted readout-caption">Fidelity after <Term id="post-selection">post-selection</Term></span>
              <BigNumber value={outcome ? outcome.checked.fidelityKept : null} digits={3} />
              {outcome && (
                <span className="mono readout-delta">
                  without checks {outcome.plain.fidelityAll.toFixed(3)}
                  <span className={outcome.checked.fidelityKept >= outcome.plain.fidelityAll ? "good" : "bad"}>
                    {" "}{outcome.checked.fidelityKept >= outcome.plain.fidelityAll ? "+" : ""}
                    {(outcome.checked.fidelityKept - outcome.plain.fidelityAll).toFixed(3)}
                  </span>
                </span>
              )}
            </div>
            <div className="keep">
              <div className="keep-row">
                <span>Shots kept</span>
                <span className="mono">{outcome ? `${outcome.checked.kept.toLocaleString("en-US")} of ${outcome.checked.shots.toLocaleString("en-US")}` : "Not run yet"}</span>
              </div>
              <div className={`keep-bar ${outcome ? "has-run" : ""}`} aria-hidden="true">
                <span style={{ width: outcome ? `${outcome.checked.acceptance * 100}%` : "0%" }} />
              </div>
              <div className="keep-row muted mono small">
                <span>kept {outcome ? (outcome.checked.acceptance * 100).toFixed(1) : "0.0"}%</span>
                <span>discarded {outcome ? (outcome.checked.shots - outcome.checked.kept).toLocaleString("en-US") : 0}</span>
              </div>
            </div>
            <div className="tiles">
              <div className="tile"><span className="mono tile-value">{outcome && outcome.checked.kept ? `×${(1 / outcome.checked.acceptance).toFixed(2)}` : "×1.00"}</span><span className="muted small">shot cost per kept sample</span></div>
              <div className="tile"><span className="mono tile-value">{outcome ? ["None", "Bronze", "Silver", "Gold"][outcome.medal] : "None"}</span><span className="muted small">{lvl.target ? `${lvl.target.silver.toFixed(3)} silver · ${lvl.target.gold.toFixed(3)} gold` : "medal"}</span></div>
            </div>
            <button className="btn btn-primary btn-lg" disabled={!built || running || !!draft} onClick={run}>
              {running ? "Running" : `Run ${lvl.shots.toLocaleString("en-US")} shots`}
            </button>
          </div>

          <div className="card computed">
            <span className="label">How this is computed</span>
            <p>
              Exact Pauli frame sampling. Depolarizing noise after every gate: p = {lvl.noise.p1} (one qubit), {lvl.noise.p2} (two qubit, including each check gate); readout flips {lvl.noise.pm}. Fidelity from the output stabilizers. {tCount(payload) > 0 && "The T gate is skipped by the sampler, so fidelity here is for the Clifford part; see the Aer comparison."}
            </p>
            <div className="computed-terms">
              {lvl.glossary.map((g) => <Term key={g} id={g} chip />)}
            </div>
          </div>
          {lvl.id === "loom-3" && <AerComparison />}
          {lvl.id === "loom-2" && (
            <div className="card computed">
              <span className="label">Verified with Qiskit Aer</span>
              <p>
                Exact density matrix simulation of the best pair of checks gives {aerCase("L2 best pair").fidelityKept.toFixed(3)} after post-selection,
                at {(aerCase("L2 best pair").acceptance * 100).toFixed(1)}% acceptance. Our in-browser sampler agrees to within 0.001.
              </p>
            </div>
          )}
        </aside>
      </div>

      {showDebrief && outcome && (
        <Debrief
          title={outcome.medal === 3 ? "Level cleared, gold" : outcome.medal === 2 ? "Level cleared, silver" : "Level cleared"}
          lines={lvl.debrief}
          onClose={() => setShowDebrief(false)}
          next={next ? { label: `Next: ${next.title}`, onClick: () => nav(`/play/loom/${idx + 2}`) } : { label: "Next: on a real quantum computer", onClick: () => nav("/play/loom/hw") }}
        />
      )}
    </div>
  );
}

type AerCase = (typeof aer.cases)[number];
function aerCase(name: string): AerCase {
  return aer.cases.find((c) => c.name === name)!;
}

/** Clifford only versus T-doped, computed exactly with Qiskit Aer (density matrix). */
function AerComparison() {
  const rows: [string, string, string, string][] = [
    ["No checks", aerCase("L2 plain").fidelityAll.toFixed(3), aerCase("L3 plain").fidelityAll.toFixed(3), "plain"],
    ["Z on q1 and Z on q3, from the input", aerCase("L2 same pair as L3").fidelityKept.toFixed(3), aerCase("L3 pair across T").fidelityKept.toFixed(3), "same"],
    ["Best pair we found", aerCase("L2 best pair").fidelityKept.toFixed(3), aerCase("L3 best pair").fidelityKept.toFixed(3), "best"],
  ];
  return (
    <div className="card computed aer">
      <span className="label">Clifford only vs T doped · exact, Qiskit Aer</span>
      <table className="aer-table">
        <thead>
          <tr><th scope="col">Fidelity</th><th scope="col">Clifford</th><th scope="col">With T</th></tr>
        </thead>
        <tbody>
          {rows.map(([k, a, b, id]) => (
            <tr key={id} className={id === "best" ? "hl" : ""}><th scope="row">{k}</th><td className="mono">{a}</td><td className="mono">{b}</td></tr>
          ))}
        </tbody>
      </table>
      <p>
        The T gate itself costs almost nothing, and checks that pass it work just as well. What it takes away is the best check:
        a Z on q0 from the input reaches the T as a Y on q1 and snags. The ceiling drops from {aerCase("L2 best pair").fidelityKept.toFixed(3)} to {aerCase("L3 best pair").fidelityKept.toFixed(3)}.
      </p>
      <span className="muted small mono">qiskit {aer.meta.qiskit} · qiskit-aer {aer.meta.qiskit_aer} · density matrix</span>
    </div>
  );
}
