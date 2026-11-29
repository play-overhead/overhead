import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { makeRng } from "@overhead/core";
import { BENCH_LEVELS, type Gate, type Readout } from "../../levels/bench";
import { type Config, type Fit, IDEAL, META, NOISY_OFF, NOISY_ON, PEC_ROWS, PNA_ROWS, RF, ZNE_FACTORS, estimate, gaussian } from "../../lib/mitigation";
import { BackIcon } from "../../components/Icons";
import { Term } from "../../components/Term";
import { BigNumber } from "../../components/BigNumber";
import { Debrief } from "../../components/Debrief";
import { play } from "../../lib/sound";
import { recordLevel } from "../../lib/progress";
import "../loom/Loom.css";
import "./Bench.css";

const GATE_LABEL: Record<Gate, string> = { none: "None", zne: "ZNE", pec: "PEC", pna: "PNA" };
const READ_LABEL: Record<Readout, string> = { none: "None", trex: "TREX", m3: "M3" };

interface Run {
  bias: number;
  est: number;
  sigma: number;
  pass: boolean;
  medal: 0 | 1 | 2 | 3;
  points?: { c: number; y: number; s: number }[];
  curve?: (c: number) => number;
}

/** Remount per level so no state from one level ever reaches another. */
export function Bench() {
  const { level } = useParams();
  return <BenchLevel key={level ?? "1"} />;
}

function BenchLevel() {
  const { level } = useParams();
  const nav = useNavigate();
  const idx = Math.max(0, BENCH_LEVELS.findIndex((l) => l.id === `bench-${level ?? "1"}`));
  const lvl = BENCH_LEVELS[idx];
  const [cfg, setCfg] = useState<Config>({ gate: "none", readout: "none", twirl: lvl.twirlDefault, zneFactors: [1, 3, 5], fit: "linear", slcIndex: 0, pnaIndex: 0 });
  const [dd, setDd] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [debrief, setDebrief] = useState(false);
  const runs = useRef(0);

  useEffect(() => {
    setCfg({ gate: "none", readout: "none", twirl: lvl.twirlDefault, zneFactors: [1, 3, 5], fit: "linear", slcIndex: 0, pnaIndex: 0 });
    setRun(null);
    setNote(null);
    setDebrief(false);
    setDd(false);
  }, [lvl.id, lvl.twirlDefault]);

  const est = useMemo(() => estimate(cfg, lvl.shots), [cfg, lvl.shots]);
  const pecRows = PEC_ROWS(cfg.twirl), pnaRows = PNA_ROWS(cfg.twirl);
  const update = (p: Partial<Config>) => {
    setCfg((c) => ({ ...c, ...p }));
    setRun(null);
    play("place");
  };

  function doRun() {
    const rng = makeRng(1000 + runs.current++ * 7919 + idx * 31);
    const e = est.mean + est.sigma * gaussian(rng);
    // Judged on the method itself, not on the luck of one draw: exact bias plus a 2 sigma error bar.
    const worst = Math.abs(est.mean - IDEAL) + 2 * est.sigma;
    const pass = worst <= lvl.margin;
    const medal: 0 | 1 | 2 | 3 = !pass ? 0 : worst <= lvl.margin * 0.8 ? 3 : worst <= lvl.margin * 0.9 ? 2 : 1;
    const points = est.zne?.map((p) => ({ ...p, y: p.y + p.s * gaussian(rng) }));
    setRun({ bias: est.mean - IDEAL, est: e, sigma: est.sigma, pass, medal, points, curve: est.zneCurve });
    play("tap");
    setTimeout(() => {
      play(pass ? "success" : "fail");
      if (pass) {
        recordLevel(lvl.id, medal, { shots: lvl.shots, depth: 6, qubits: 6 });
        setTimeout(() => setDebrief(true), 900);
      }
    }, 350);
  }

  // number line
  const lo = 0.4, hi = 1.0, W = 900, X = (v: number) => 30 + ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * (W - 60);
  const rawNoisy = RF * (cfg.twirl ? NOISY_ON : NOISY_OFF);
  const next = BENCH_LEVELS[idx + 1];

  return (
    <div className="loom">
      <header className="level-head">
        <Link to="/" className="icon-btn" aria-label="Back to the campaign" onClick={() => play("tap")}><BackIcon /></Link>
        <div className="level-title">
          <span className="label">Bias Bench · Level {lvl.number}</span>
          <h1>{lvl.title}</h1>
        </div>
        <nav className="level-steps" aria-label="Levels">
          {BENCH_LEVELS.map((l, i) => (
            <Link key={l.id} to={`/play/bench/${i + 1}`} aria-current={i === idx ? "step" : undefined} onClick={() => play("tap")}>{l.number}</Link>
          ))}
        </nav>
        <div className="level-ledger">
          <span className="chip"><span className="dot" style={{ background: "var(--qubits)" }} />Qubits {META.N}</span>
          <span className="chip"><span className="dot" style={{ background: "var(--time)" }} />{META.steps * 2} noisy layers</span>
          <span className="chip"><span className="dot" style={{ background: "var(--shots)" }} />Shots {lvl.shots.toLocaleString("en-US")}</span>
        </div>
      </header>
      <p className="level-intro">{lvl.intro}</p>

      <section className="card loom-stage">
        <div className="loom-toolbar">
          <span className="loom-goal">{lvl.goal}</span>
          <span className="mono small muted">⟨Z{META.N / 2}⟩ after {META.steps} Trotter steps of a {META.N} qubit Ising chain</span>
        </div>
        <svg viewBox={`0 0 ${W} 120`} style={{ width: "100%", height: "auto" }} role="img" aria-label={`Number line. Ideal value ${IDEAL.toFixed(3)}.${run ? ` Your estimate ${run.est.toFixed(3)} plus or minus ${(2 * run.sigma).toFixed(3)}.` : ""}`}>
          <line x1="30" x2={W - 30} y1="70" y2="70" stroke="var(--line-strong)" strokeWidth="2" />
          {[0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((t) => (
            <g key={t}><line x1={X(t)} x2={X(t)} y1="64" y2="76" stroke="var(--line-strong)" strokeWidth="2" /><text x={X(t)} y="98" textAnchor="middle" fontSize="12" className="mono" fill="var(--muted)">{t.toFixed(1)}</text></g>
          ))}
          <rect x={X(IDEAL - lvl.margin)} y="40" width={X(IDEAL + lvl.margin) - X(IDEAL - lvl.margin)} height="60" rx="6" fill="var(--ok)" opacity="0.16" />
          <line x1={X(IDEAL)} x2={X(IDEAL)} y1="34" y2="106" stroke="var(--ok)" strokeWidth="2" strokeDasharray="4 4" />
          <text x={X(IDEAL)} y="24" textAnchor="middle" fontSize="12" className="mono" fill="var(--ok-ink)">ideal {IDEAL.toFixed(3)}</text>
          <circle cx={X(rawNoisy)} cy="70" r="8" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
          <text x={X(rawNoisy)} y="46" textAnchor="middle" fontSize="12" className="mono" fill="var(--muted)">raw {rawNoisy.toFixed(3)}</text>
          {run && (
            <g>
              <line x1={X(run.est - 2 * run.sigma)} x2={X(run.est + 2 * run.sigma)} y1="70" y2="70" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" />
              <line x1={X(run.est - 2 * run.sigma)} x2={X(run.est - 2 * run.sigma)} y1="60" y2="80" stroke="var(--accent)" strokeWidth="2" />
              <line x1={X(run.est + 2 * run.sigma)} x2={X(run.est + 2 * run.sigma)} y1="60" y2="80" stroke="var(--accent)" strokeWidth="2" />
              <circle cx={X(run.est)} cy="70" r="9" fill="var(--accent)" className="bench-pop" />
              <text x={X(run.est)} y="118" textAnchor="middle" fontSize="12" className="mono" fill="var(--accent)">{run.est.toFixed(3)} ± {(2 * run.sigma).toFixed(3)}</text>
            </g>
          )}
        </svg>
      </section>

      <div className="row">
        <section className="card bench-rack" style={{ flex: "1 1 280px" }}>
          <span className="label">Module rack</span>
          <div className="rack-group">
            <span className="rack-head">Suppress</span>
            <div className="rack-row">
              <button className={`mod ${cfg.twirl ? "on" : ""}`} aria-pressed={cfg.twirl} disabled={!lvl.twirlChoice}
                onClick={() => { update({ twirl: !cfg.twirl }); setNote(!cfg.twirl ? "Twirling on: the over-rotation becomes Pauli noise, and the learner can now see it." : "Twirling off: part of the noise is coherent and invisible to the learned model."); }}>
                Pauli twirling
              </button>
              {lvl.dd && (
                <button className={`mod ${dd ? "on" : ""}`} aria-pressed={dd} onClick={() => { setDd(!dd); play("place"); setNote("Dynamical decoupling protects idle qubits. Every qubit here is busy in every layer, so it changes nothing."); }}>
                  Dynamical decoupling
                </button>
              )}
            </div>
          </div>
          <div className="rack-group">
            <span className="rack-head">Readout errors</span>
            <div className="rack-row" role="radiogroup" aria-label="Readout mitigation">
              {lvl.readouts.map((r) => (
                <button key={r} role="radio" aria-checked={cfg.readout === r} className={`mod ${cfg.readout === r ? "on" : ""}`} onClick={() => { update({ readout: r }); setNote(r === "none" ? `Readout flips shrink every Z value by ${RF.toFixed(2)}.` : r === "trex" ? "TREX: twirl the readout, calibrate the shrink factor, divide it out. Uses 10% of your shots." : "M3: calibrate and invert the readout matrix. For one measured qubit it matches TREX. Uses 10% of your shots."); }}>
                  {READ_LABEL[r]}
                </button>
              ))}
            </div>
          </div>
          <div className="rack-group">
            <span className="rack-head">Gate noise</span>
            <div className="rack-row" role="radiogroup" aria-label="Gate noise mitigation">
              {lvl.gates.map((g) => (
                <button key={g} role="radio" aria-checked={cfg.gate === g} className={`mod ${cfg.gate === g ? "on accent" : ""}`} onClick={() => { update({ gate: g }); setNote(null); }}>
                  {GATE_LABEL[g]}
                </button>
              ))}
            </div>
          </div>
          {note && <div className="loom-message" aria-live="polite"><span>{note}</span></div>}
          <div className="computed-terms">{lvl.glossary.map((g) => <Term key={g} id={g} chip />)}{lvl.twirlChoice && <Term id="twirling" chip />}{lvl.dd && <Term id="dd" chip />}</div>
        </section>

        <section className="card bench-method" style={{ flex: "999 1 420px", minWidth: 0 }}>
          {cfg.gate === "zne" && (
            <>
              <div className="loom-toolbar">
                <span className="label">Noise factors · tap to choose</span>
                <div className="pill-toggle" role="group" aria-label="Fit">
                  {(["linear", "exponential"] as Fit[]).map((f) => <button key={f} aria-pressed={cfg.fit === f} onClick={() => update({ fit: f })}>{f === "linear" ? "Linear fit" : "Exponential fit"}</button>)}
                </div>
              </div>
              <div className="rack-row">
                {ZNE_FACTORS.map((c) => {
                  const on = cfg.zneFactors.includes(c);
                  return <button key={c} className={`mod mono ${on ? "on" : ""}`} aria-pressed={on} onClick={() => update({ zneFactors: on ? cfg.zneFactors.filter((x) => x !== c) : [...cfg.zneFactors, c] })}>×{c}</button>;
                })}
              </div>
              <ZneChart run={run} />
              <p className="bench-note">Each factor gets an equal share of the shots. Factors far from 1 give leverage; factors near 1 give precision.</p>
            </>
          )}
          {cfg.gate === "pec" && (
            <>
              <span className="label">Shaded lightcone · bias tolerance</span>
              <div className="slider">
                <label htmlFor="slc"><span>Skip errors whose bounded effect is below</span><span className="mono">{pecRows[cfg.slcIndex].tol === 0 ? "0 (full PEC)" : pecRows[cfg.slcIndex].tol}</span></label>
                <input id="slc" type="range" min={0} max={pecRows.length - 1} step={1} value={cfg.slcIndex} onChange={(e) => update({ slcIndex: Number(e.target.value) })} />
              </div>
              <div className="stats">
                <div className="stat"><span className="v mono">γ² = {pecRows[cfg.slcIndex].gamma2.toFixed(2)}</span><span className="k">sampling overhead</span></div>
                <div className="stat"><span className="v mono">{(100 * (1 - pecRows[cfg.slcIndex].gamma2 / pecRows[0].gamma2)).toFixed(0)}%</span><span className="k">cheaper than full PEC</span></div>
                <div className="stat"><span className="v mono">≤ {pecRows[cfg.slcIndex].biasBound.toFixed(3)}</span><span className="k">guaranteed bias bound</span></div>
              </div>
              {!cfg.twirl && <p className="bound-warning">This bound only covers noise the learned model can see. Without twirling, the coherent over-rotation is outside it.</p>}
              <CostBar rows={pecRows.map((r) => r.gamma2)} i={cfg.slcIndex} label="γ²" />
              <p className="bench-note">Bounds and local scales from qiskit-addon-slc (forward and backward bounds, merged with the learned rates).</p>
            </>
          )}
          {cfg.gate === "pna" && (
            <>
              <span className="label">Propagated noise absorption · truncation</span>
              <div className="slider">
                <label htmlFor="pna"><span>Terms kept while propagating</span><span className="mono">{pnaRows[cfg.pnaIndex].maxErr} / {pnaRows[cfg.pnaIndex].maxObs}</span></label>
                <input id="pna" type="range" min={0} max={pnaRows.length - 1} step={1} value={cfg.pnaIndex} onChange={(e) => update({ pnaIndex: Number(e.target.value) })} />
              </div>
              <div className="stats">
                <div className="stat"><span className="v mono">{pnaRows[cfg.pnaIndex].terms}</span><span className="k">Pauli terms in the new observable</span></div>
                <div className="stat"><span className="v mono">×{(pnaRows[cfg.pnaIndex].norm1 ** 2).toFixed(2)}</span><span className="k">shot overhead</span></div>
              </div>
              <CostBar rows={pnaRows.map((r) => r.terms)} i={cfg.pnaIndex} label="terms" />
              <p className="bench-note">Observables from qiskit-addon-pna generate_noise_mitigating_observable, run on the same learned noise model.</p>
            </>
          )}
          {cfg.gate === "none" && (
            <div className="bench-empty">
              <span className="label">No gate mitigation</span>
              <p>The raw average is pulled toward zero by noise in {META.steps * 2} layers of two qubit gates. Pick a method from the rack.</p>
            </div>
          )}
        </section>

        <aside className="card readout" style={{ flex: "1 1 300px" }}>
          <div className="readout-head"><span className="label">Estimate</span><span className="label">Band ±{lvl.margin}</span></div>
          <BigNumber value={run ? run.est : null} />
          <span className="mono readout-delta">
            {run ? <>error bar ± {(2 * run.sigma).toFixed(3)} · this draw off by {Math.abs(run.est - IDEAL).toFixed(3)}</> : <>forecast error bar ± {(2 * est.sigma).toFixed(3)}</>}
          </span>
          <div className="tiles">
            <div className="tile"><span className="mono tile-value">×{est.overhead.toFixed(2)}</span><span className="muted small">shot overhead</span></div>
            <div className="tile"><span className="mono tile-value">{run ? ["None", "Bronze", "Silver", "Gold"][run.medal] : "None"}</span><span className="muted small">medal</span></div>
          </div>
          {run && (
            <div className="tiles">
              <div className="tile"><span className="mono tile-value">{run.bias >= 0 ? "+" : ""}{run.bias.toFixed(4)}</span><span className="muted small">exact bias of this method</span></div>
              <div className="tile"><span className="mono tile-value">{(Math.abs(run.bias) + 2 * run.sigma).toFixed(4)}</span><span className="muted small">bias + 2σ, must be ≤ {lvl.margin}</span></div>
            </div>
          )}
          {run && (
            <div className={`verdict ${run.pass ? "ok" : "bad"}`}>
              {run.pass
                ? "Inside the band: bias and error bar together fit."
                : Math.abs(run.bias) > lvl.margin / 2
                  ? "Biased: more shots will not fix this. Change the method or what the noise model can see."
                  : "Nearly unbiased, but the error bar is too wide. Cut the overhead or spend shots better."}
            </div>
          )}
          <button className="btn btn-primary btn-lg" onClick={doRun}>Run {lvl.shots.toLocaleString("en-US")} shots</button>
          <p className="bench-note">Means are exact density matrix results (Qiskit {META.qiskit}). Each run draws one estimate with the method's exact variance; the medal is judged on exact bias plus 2σ, not on luck.</p>
        </aside>
      </div>

      {debrief && run && (
        <Debrief
          title={["", "Inside the band", "Inside the band, silver", "Inside the band, gold"][run.medal]}
          lines={lvl.debrief}
          onClose={() => setDebrief(false)}
          next={next ? { label: `Next: ${next.title}`, onClick: () => nav(`/play/bench/${idx + 2}`) } : { label: "Back to the campaign", onClick: () => nav("/") }}
        />
      )}
    </div>
  );

  function ZneChart({ run }: { run: Run | null }) {
    const W2 = 520, H2 = 220, l = 44, r = 16, t = 14, b = 34;
    const x = (c: number) => l + (c / 5) * (W2 - l - r);
    const y = (v: number) => t + (1 - v) * (H2 - t - b);
    return (
      <svg viewBox={`0 0 ${W2} ${H2}`} style={{ width: "100%", height: "auto" }} role="img" aria-label="Measured value against noise factor, with the fitted curve extrapolated to zero">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}><line x1={l} x2={W2 - r} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x={l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" className="mono" fill="var(--muted)">{v}</text></g>
        ))}
        {[0, 1, 2, 3, 4, 5].map((c) => <text key={c} x={x(c)} y={H2 - 12} textAnchor="middle" fontSize="11" className="mono" fill="var(--muted)">{c}</text>)}
        <line x1={l} x2={W2 - r} y1={y(IDEAL)} y2={y(IDEAL)} stroke="var(--ok)" strokeDasharray="4 4" />
        {run?.curve && (
          <polyline fill="none" stroke="var(--accent)" strokeWidth="2" points={Array.from({ length: 51 }, (_, k) => `${x(k / 10)},${y(Math.min(1, Math.max(0, run.curve!(k / 10))))}`).join(" ")} />
        )}
        {run?.points?.map((p) => (
          <g key={p.c}>
            <line x1={x(p.c)} x2={x(p.c)} y1={y(p.y + 2 * p.s)} y2={y(p.y - 2 * p.s)} stroke="var(--ink)" strokeWidth="1.5" />
            <circle cx={x(p.c)} cy={y(p.y)} r="5" fill="var(--ink)" stroke="var(--surface)" strokeWidth="2" />
          </g>
        ))}
        {run && <circle cx={x(0)} cy={y(run.est)} r="7" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />}
        {!run && <text x={(W2 + l) / 2} y={H2 / 2} textAnchor="middle" fontSize="13" fill="var(--muted)">Run to measure at each noise factor</text>}
      </svg>
    );
  }
}

function CostBar({ rows, i, label }: { rows: number[]; i: number; label: string }) {
  const max = Math.max(...rows);
  return (
    <div className="costbar" aria-hidden="true">
      {rows.map((v, k) => (
        <div key={k} className={`cb ${k === i ? "on" : ""}`} style={{ height: `${Math.max(8, (v / max) * 100)}%` }} title={`${label} ${v}`} />
      ))}
    </div>
  );
}
