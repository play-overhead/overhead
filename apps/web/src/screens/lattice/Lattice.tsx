import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  decodeMWPM, decodeUnionFind, decodingGraph, isLogicalFailure, makeRng, sampleErrors, surfaceCode, syndrome,
} from "@overhead/core";
import { LATTICE_LEVELS } from "../../levels/lattice";
import { BackIcon } from "../../components/Icons";
import { Term } from "../../components/Term";
import { Debrief } from "../../components/Debrief";
import { play } from "../../lib/sound";
import { recordLevel } from "../../lib/progress";
import { CELL, ORIGIN, checkXY, dataXY, halfDiscPath, pathQubits } from "./geometry";
import "../loom/Loom.css";
import "./Lattice.css";

type Partner = number | "top" | "bottom";
type View = "you" | "mwpm" | "uf";
interface RoundResult {
  you: { fail: boolean; weight: number };
  mwpm: { fail: boolean; weight: number };
  uf: { fail: boolean; weight: number };
}

/** Remount per level so no state from one level ever reaches another. */
export function Lattice() {
  const { level } = useParams();
  return <LatticeLevel key={level ?? "1"} />;
}

function LatticeLevel() {
  const { level } = useParams();
  const nav = useNavigate();
  const idx = Math.max(0, LATTICE_LEVELS.findIndex((l) => l.id === `lattice-${level ?? "1"}`));
  const lvl = LATTICE_LEVELS[idx];
  const code = useMemo(() => surfaceCode(lvl.d), [lvl.d]);
  const graph = useMemo(() => decodingGraph(code, "X"), [code]);

  const [round, setRound] = useState(0);
  const [pairs, setPairs] = useState<Map<number, Partner>>(new Map());
  const [selected, setSelected] = useState<number | null>(null);
  const [phase, setPhase] = useState<"pair" | "reveal">("pair");
  const [view, setView] = useState<View>("you");
  const [results, setResults] = useState<RoundResult[]>([]);
  const [debrief, setDebrief] = useState(false);

  useEffect(() => {
    setRound(0);
    setResults([]);
    setDebrief(false);
  }, [lvl.id]);

  const err = useMemo(() => {
    const rng = makeRng(lvl.seed + round * 7919);
    const max = lvl.d === 3 ? 6 : 12;
    for (;;) {
      const e = sampleErrors(code, lvl.p, rng);
      const s = syndrome(code, e, "X");
      if (s.length >= 1 && s.length <= max) return e;
    }
  }, [lvl, round, code]);
  const defects = useMemo(() => syndrome(code, err, "X"), [code, err]);

  useEffect(() => {
    setPairs(new Map());
    setSelected(null);
    setPhase("pair");
    setView("you");
  }, [round, lvl.id]);

  const yourCorrection = useMemo(() => {
    const c = new Uint8Array(code.nData);
    const done = new Set<number>();
    pairs.forEach((partner, a) => {
      if (done.has(a)) return;
      done.add(a);
      if (typeof partner === "number") done.add(partner);
      for (const q of pathQubits(code, graph, a, partner)) c[q] ^= 1;
    });
    return c;
  }, [pairs, code, graph]);

  const decoders = useMemo(() => {
    const m = decodeMWPM(graph, defects, code.nData);
    const u = decodeUnionFind(graph, defects, code.nData);
    return { mwpm: m.correction, uf: u.correction, mw: m.weight, uw: u.weight };
  }, [graph, defects, code.nData]);

  const allPaired = defects.every((d) => pairs.has(d));
  const weightOf = (c: Uint8Array) => c.reduce((a, b) => a + b, 0);
  const failOf = (c: Uint8Array) => isLogicalFailure(code, err.map((v, q) => v ^ c[q]), "X");

  function tapDefect(id: number) {
    if (phase !== "pair") return;
    const partner = pairs.get(id);
    if (partner !== undefined) {
      const next = new Map(pairs);
      next.delete(id);
      if (typeof partner === "number") next.delete(partner);
      setPairs(next);
      play("tap");
      return;
    }
    if (selected === null) {
      setSelected(id);
      play("tap");
    } else if (selected === id) {
      setSelected(null);
      play("tap");
    } else {
      const next = new Map(pairs);
      next.set(selected, id);
      next.set(id, selected);
      setPairs(next);
      setSelected(null);
      play("place");
    }
  }

  function tapEdge(side: "top" | "bottom") {
    if (phase !== "pair" || selected === null) {
      play("invalid");
      return;
    }
    const next = new Map(pairs);
    next.set(selected, side);
    setPairs(next);
    setSelected(null);
    play("place");
  }

  function apply() {
    const r: RoundResult = {
      you: { fail: failOf(yourCorrection), weight: weightOf(yourCorrection) },
      mwpm: { fail: failOf(decoders.mwpm), weight: decoders.mw },
      uf: { fail: failOf(decoders.uf), weight: weightOf(decoders.uf) },
    };
    const all = [...results, r];
    setResults(all);
    setPhase("reveal");
    play(r.you.fail ? "fail" : "valid");
    if (all.length === lvl.rounds) {
      const survived = all.filter((x) => !x.you.fail).length;
      const mw = all.filter((x) => !x.mwpm.fail).length;
      const passed = survived >= lvl.pass;
      const medal: 0 | 1 | 2 | 3 = !passed ? 0 : survived >= mw ? 3 : survived >= lvl.pass + 1 ? 2 : 1;
      if (passed) {
        setTimeout(() => play("success"), 500);
        recordLevel(lvl.id, medal, { shots: 0, depth: lvl.rounds, qubits: 2 * lvl.d * lvl.d - 1 });
        setTimeout(() => setDebrief(true), 1100);
      }
    }
  }

  const levelDone = results.length === lvl.rounds;
  const survived = results.filter((x) => !x.you.fail).length;
  const shown = phase === "reveal" ? (view === "you" ? yourCorrection : view === "mwpm" ? decoders.mwpm : decoders.uf) : yourCorrection;
  const W = 2 * ORIGIN + (lvl.d - 1) * CELL;
  const topY = ORIGIN - CELL * 0.62, botY = ORIGIN + (lvl.d - 1) * CELL + CELL * 0.62;
  const current = results[round];
  const next = LATTICE_LEVELS[idx + 1];

  return (
    <div className="loom">
      <header className="level-head">
        <Link to="/" className="icon-btn" aria-label="Back to the campaign" onClick={() => play("tap")}><BackIcon /></Link>
        <div className="level-title">
          <span className="label">Lattice · Level {lvl.number}</span>
          <h1>{lvl.title}</h1>
        </div>
        <nav className="level-steps" aria-label="Levels">
          {LATTICE_LEVELS.map((l, i) => (
            <Link key={l.id} to={`/play/lattice/${i + 1}`} aria-current={i === idx ? "step" : undefined} onClick={() => play("tap")}>{l.number}</Link>
          ))}
          <Link to="/play/lattice/lab" onClick={() => play("tap")}>Lab</Link>
        </nav>
        <div className="level-ledger">
          <span className="chip"><span className="dot" style={{ background: "var(--qubits)" }} />Qubits {code.nData} + {code.checks.length}</span>
          <span className="chip"><span className="dot" style={{ background: "var(--time)" }} />Round {Math.min(round + 1, lvl.rounds)} of {lvl.rounds}</span>
          <span className="chip"><span className="dot" style={{ background: "var(--shots)" }} />p = {lvl.p}</span>
        </div>
      </header>

      <p className="level-intro">{lvl.intro}</p>

      <div className="row">
        <section className="grow card loom-stage">
          <div className="loom-toolbar">
            <span className="loom-goal">{lvl.goal}</span>
            {phase === "reveal" && (
              <div className="pill-toggle" role="group" aria-label="Which correction to show">
                {(["you", "mwpm", "uf"] as View[]).map((v) => (
                  <button key={v} aria-pressed={view === v} onClick={() => { setView(v); play("tap"); }}>
                    {v === "you" ? "Yours" : v === "mwpm" ? "MWPM" : "Union-Find"}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="lattice-wrap">
            <svg viewBox={`0 0 ${W} ${W}`} className="lattice-svg" role="group" aria-label={`Distance ${lvl.d} surface code with ${defects.length} lit checks`}>
              {code.checks.map((c) => {
                const lit = defects.includes(c.id);
                const fill = c.type === "X" ? "var(--pauli-x)" : "var(--pauli-z)";
                const op = lit ? 0.9 : c.type === "Z" ? 0.22 : 0.12;
                const color = lit ? "var(--shots)" : fill;
                return c.qubits.length === 4 ? (
                  <rect key={c.id} x={ORIGIN + c.i * CELL} y={ORIGIN + c.j * CELL} width={CELL} height={CELL} fill={color} opacity={op} />
                ) : (
                  <path key={c.id} d={halfDiscPath(code, c.id)} fill={color} opacity={op} />
                );
              })}
              {Array.from({ length: lvl.d }, (_, k) => (
                <g key={k} stroke="var(--line-strong)" strokeWidth="1">
                  <line x1={ORIGIN} x2={ORIGIN + (lvl.d - 1) * CELL} y1={ORIGIN + k * CELL} y2={ORIGIN + k * CELL} />
                  <line y1={ORIGIN} y2={ORIGIN + (lvl.d - 1) * CELL} x1={ORIGIN + k * CELL} x2={ORIGIN + k * CELL} />
                </g>
              ))}

              {(["top", "bottom"] as const).map((side) => {
                const y = side === "top" ? topY : botY;
                const armed = phase === "pair" && selected !== null;
                return (
                  <g key={side}>
                    <rect
                      x={ORIGIN - CELL * 0.3} y={y - 9} width={(lvl.d - 1) * CELL + CELL * 0.6} height={18} rx={9}
                      className={`edge-bar ${armed ? "armed" : ""}`}
                      tabIndex={armed ? 0 : -1} role="button" aria-label={`Pair the selected check with the ${side} edge`}
                      onClick={() => tapEdge(side)}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tapEdge(side))}
                    />
                    <text x={ORIGIN + ((lvl.d - 1) * CELL) / 2} y={y + 4} textAnchor="middle" fontSize="10" className="mono" fill="var(--muted)" pointerEvents="none">{side} edge</text>
                  </g>
                );
              })}

              {/* pair links */}
              {[...pairs.entries()].map(([a, b]) => {
                if (typeof b === "number" && b < a) return null;
                const A = checkXY(code, a);
                const B = typeof b === "number" ? checkXY(code, b) : { x: A.x, y: b === "top" ? topY : botY };
                return <line key={`p${a}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="5 5" opacity={phase === "reveal" && view !== "you" ? 0.25 : 0.9} />;
              })}

              {/* data qubits */}
              {Array.from({ length: code.nData }, (_, q) => {
                const { x, y } = dataXY(code, q);
                const corr = shown[q] === 1;
                return (
                  <g key={q}>
                    <circle cx={x} cy={y} r={corr ? 9 : 6} fill={corr ? "var(--accent)" : "var(--ink-2)"} />
                    {phase === "reveal" && err[q] === 1 && <circle cx={x} cy={y} r={14} fill="none" stroke="var(--error)" strokeWidth="3" />}
                  </g>
                );
              })}

              {/* defects */}
              {defects.map((id) => {
                const { x, y } = checkXY(code, id);
                const sel = selected === id, paired = pairs.has(id);
                return (
                  <g key={`d${id}`} role="button" tabIndex={phase === "pair" ? 0 : -1} aria-label={`Lit check ${id}${paired ? ", paired" : ""}${sel ? ", selected" : ""}`}
                    style={{ cursor: phase === "pair" ? "pointer" : "default" }} onClick={() => tapDefect(id)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tapDefect(id))}>
                    <circle cx={x} cy={y} r={22} fill="transparent" />
                    {sel && <circle cx={x} cy={y} r={18} fill="none" stroke="var(--accent)" strokeWidth="3" className="pulse" />}
                    <circle cx={x} cy={y} r={11} fill={paired ? "var(--accent)" : "#ffffff"} stroke="var(--shots)" strokeWidth="3" />
                  </g>
                );
              })}
            </svg>
            <div className="lattice-legend">
              <span><span className="lg lg-defect" />Lit check</span>
              <span><span className="lg lg-corr" />Correction</span>
              {phase === "reveal" && <span><span className="lg lg-err" />True error</span>}
            </div>
          </div>
          <div className="loom-message" aria-live="polite">
            <span>
              {phase === "pair"
                ? selected !== null
                  ? "Now tap another lit check, or the top or bottom edge."
                  : allPaired
                    ? "Every check is paired. Apply your correction."
                    : `${defects.length - pairs.size} of ${defects.length} lit checks still unpaired. Tap one to start a pair. Tap a paired check to undo.`
                : current?.you.fail
                  ? "Logical error. Your correction plus the real error formed a chain from top to bottom: invisible to every check, and it flipped the encoded qubit."
                  : "Survived. Your correction differs from the real error by stabilizers only, which do nothing to the encoded qubit."}
            </span>
          </div>
        </section>

        <aside className="side loom-side">
          <div className="card readout">
            <div className="readout-head">
              <span className="label">This round</span>
              <span className="label">Survived {survived} of {results.length}</span>
            </div>
            <div className="round-dots" role="img" aria-label={`Round progress: ${survived} survived of ${results.length} played, ${lvl.rounds} in total`}>
              {Array.from({ length: lvl.rounds }, (_, r) => (
                <span key={r} className={`rd ${results[r] ? (results[r].you.fail ? "bad" : "good") : r === round ? "now" : ""}`} />
              ))}
            </div>
            {phase === "reveal" && current ? (
              <table className="aer-table">
                <thead><tr><th scope="col">Decoder</th><th scope="col">Flips</th><th scope="col">Result</th></tr></thead>
                <tbody>
                  {(["you", "mwpm", "uf"] as const).map((k) => (
                    <tr key={k}>
                      <th scope="row">{k === "you" ? "You" : k === "mwpm" ? "MWPM" : "Union-Find"}</th>
                      <td className="mono">{current[k].weight}</td>
                      <td className={current[k].fail ? "res-bad" : "res-good"}>{current[k].fail ? "Logical error" : "Survived"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
                The <Term id="decoder">decoder</Term> only sees the lit checks, never the errors. Your job is the same.
              </p>
            )}
            {phase === "pair" ? (
              <button className="btn btn-primary btn-lg" disabled={!allPaired} onClick={apply}>Apply correction</button>
            ) : levelDone ? (
              <button className="btn btn-primary btn-lg" onClick={() => { setRound(0); setResults([]); play("tap"); }}>Play again</button>
            ) : (
              <button className="btn btn-primary btn-lg" onClick={() => { setRound(round + 1); play("tap"); }}>Next round</button>
            )}
          </div>
          <div className="card computed">
            <span className="label">How this is computed</span>
            <p>
              Rotated surface code, distance {lvl.d}. Each data qubit suffers an X error with probability {lvl.p}; checks are perfect (code capacity).
              MWPM is solved exactly and matches PyMatching on every test syndrome. Union-Find follows Delfosse and Nickerson.
            </p>
            <div className="computed-terms">{lvl.glossary.map((g) => <Term key={g} id={g} chip />)}</div>
          </div>
        </aside>
      </div>

      {debrief && (
        <Debrief
          title={survived === lvl.rounds ? "Every round survived" : "Level cleared"}
          lines={lvl.debrief}
          onClose={() => setDebrief(false)}
          next={next ? { label: `Next: ${next.title}`, onClick: () => nav(`/play/lattice/${idx + 2}`) } : { label: "Open the threshold lab", onClick: () => nav("/play/lattice/lab") }}
        />
      )}
    </div>
  );
}
