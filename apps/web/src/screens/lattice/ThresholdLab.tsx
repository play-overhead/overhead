import { useMemo, useState } from "react";
import { Link } from "react-router";
import data from "../../data/threshold.json";
import uf from "../../data/threshold_uf.json";
import { BackIcon } from "../../components/Icons";
import { Term } from "../../components/Term";
import { play } from "../../lib/sound";
import "../loom/Loom.css";
import "./Lattice.css";

type Row = { p: number; pl: number; err: number; shots: number };
type Mode = "cc-mwpm" | "cc-uf" | "circuit";
const DS = ["3", "5", "7"] as const;

const MODES: Record<Mode, { label: string; rows: Record<string, Row[]>; source: string; noise: string }> = {
  "cc-mwpm": { label: "Code capacity, MWPM", rows: data.codeCapacity, source: `PyMatching ${data.meta.pymatching}, 40,000 shots per point`, noise: "X errors on data qubits only, perfect checks. The setting you just played." },
  "cc-uf": { label: "Code capacity, Union-Find", rows: uf.codeCapacity, source: "Overhead's own Union-Find decoder, 20,000 shots per point", noise: "Same noise. A faster decoder with a slightly lower threshold." },
  circuit: { label: "Circuit level, Stim", rows: data.circuitLevel, source: `Stim ${data.meta.stim} memory experiment, d rounds, PyMatching ${data.meta.pymatching}, 40,000 shots per point`, noise: "Every gate, reset and measurement is noisy, and checks are repeated d times. Much closer to real hardware." },
};

/** Largest p at which the logical error rate still falls from d=3 to d=7 (no interpolation). */
function crossing(rows: Record<string, Row[]>) {
  const r3 = rows["3"], r7 = rows["7"];
  let below = r3[0].p, above = r3[r3.length - 1].p;
  for (let i = 0; i < r3.length; i++) {
    if (r7[i].pl < r3[i].pl) below = r3[i].p;
    else { above = r3[i].p; break; }
  }
  return { below, above };
}

export function ThresholdLab() {
  const [mode, setMode] = useState<Mode>("cc-mwpm");
  const [pi, setPi] = useState(1);
  const [table, setTable] = useState(false);
  const [hover, setHover] = useState<{ d: string; r: Row; x: number; y: number } | null>(null);
  const m = MODES[mode];
  const ps = m.rows["3"].map((r) => r.p);
  const idx = Math.min(pi, ps.length - 1);
  const cross = useMemo(() => crossing(m.rows), [m]);

  // log-log chart geometry
  const W = 640, H = 400, L = 64, R = 70, T = 20, B = 52;
  const allP = ps, allY = DS.flatMap((d) => m.rows[d].map((r) => Math.max(r.pl, 1e-4)));
  const x0 = Math.log10(allP[0]), x1 = Math.log10(allP[allP.length - 1]);
  const y0 = Math.floor(Math.log10(Math.min(...allY))), y1 = 0;
  const sx = (p: number) => L + ((Math.log10(p) - x0) / (x1 - x0)) * (W - L - R);
  const sy = (v: number) => T + ((y1 - Math.log10(Math.max(v, 1e-4))) / (y1 - y0)) * (H - T - B);
  const yTicks = Array.from({ length: y1 - y0 + 1 }, (_, k) => 10 ** (y0 + k));

  const at = DS.map((d) => ({ d, r: m.rows[d][idx] }));
  const better = at[2].r.pl < at[0].r.pl;

  return (
    <div className="loom">
      <header className="level-head">
        <Link to="/play/lattice/2" className="icon-btn" aria-label="Back to the Lattice" onClick={() => play("tap")}><BackIcon /></Link>
        <div className="level-title">
          <span className="label">Lattice · Threshold lab</span>
          <h1>When do more qubits help?</h1>
        </div>
        <div className="pill-toggle" role="group" aria-label="Noise model and decoder" style={{ marginLeft: "auto", flexWrap: "wrap" }}>
          {(Object.keys(MODES) as Mode[]).map((k) => (
            <button key={k} aria-pressed={mode === k} onClick={() => { setMode(k); setPi(1); play("tap"); }}>{MODES[k].label}</button>
          ))}
        </div>
      </header>
      <p className="level-intro">
        Each line is a surface code of a different size. Below the <Term id="threshold">threshold</Term>, every step up in distance cuts the logical error rate. Above it, adding qubits adds more ways to fail than it fixes.
      </p>

      <div className="row">
        <section className="grow card loom-stage">
          <div className="loom-toolbar">
            <span className="loom-goal">Logical error rate per {mode === "circuit" ? "experiment" : "round"}, against physical error rate p</span>
            <button className="btn" style={{ height: 36, fontSize: 13 }} onClick={() => setTable(!table)}>{table ? "Show chart" : "Show table"}</button>
          </div>
          {table ? (
            <div style={{ overflowX: "auto" }}>
              <table className="aer-table">
                <thead><tr><th scope="col">p</th>{DS.map((d) => <th key={d} scope="col">d = {d}</th>)}</tr></thead>
                <tbody>
                  {ps.map((p, i) => (
                    <tr key={p}><th scope="row" className="mono">{p}</th>{DS.map((d) => <td key={d} className="mono">{m.rows[d][i].pl.toFixed(4)} ± {m.rows[d][i].err.toFixed(4)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ position: "relative" }}>
              <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto" }} role="img" aria-label={`Log log chart of logical against physical error rate for distances 3, 5 and 7. The curves cross between p = ${cross.below} and ${cross.above}.`} onMouseLeave={() => setHover(null)}>
                <rect x={sx(cross.below)} y={T} width={Math.max(2, sx(cross.above) - sx(cross.below))} height={H - T - B} fill="var(--surface-sunk)" />
                <text x={(sx(cross.below) + sx(cross.above)) / 2} y={T + 14} textAnchor="middle" fontSize="11" className="mono" fill="var(--muted)">threshold</text>
                {yTicks.map((v) => (
                  <g key={v}>
                    <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="var(--line)" />
                    <text x={L - 8} y={sy(v) + 4} textAnchor="end" fontSize="11" className="mono" fill="var(--muted)">{v >= 0.01 ? v : v.toExponential(0)}</text>
                  </g>
                ))}
                {ps.filter((p, i) => i === 0 || sx(p) - sx(ps[i - 1]) >= 34 || i % 2 === 0).map((p) => (
                  <text key={p} x={sx(p)} y={H - B + 18} textAnchor="middle" fontSize="11" className="mono" fill="var(--muted)">{p}</text>
                ))}
                <text x={(L + W - R) / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--muted)">physical error rate p</text>
                <line x1={sx(ps[idx])} x2={sx(ps[idx])} y1={T} y2={H - B} stroke="var(--ink)" strokeDasharray="3 4" opacity="0.5" />
                {DS.map((d) => {
                  const rows = m.rows[d];
                  const pts = rows.map((r) => `${sx(r.p)},${sy(r.pl)}`).join(" ");
                  const last = rows[rows.length - 1];
                  return (
                    <g key={d}>
                      <polyline points={pts} fill="none" stroke={`var(--d${d})`} strokeWidth="2" strokeLinejoin="round" />
                      {rows.map((r) => (
                        <g key={r.p}>
                          <line x1={sx(r.p)} x2={sx(r.p)} y1={sy(r.pl + r.err)} y2={sy(Math.max(r.pl - r.err, 1e-4))} stroke={`var(--d${d})`} strokeWidth="1.5" />
                          <circle cx={sx(r.p)} cy={sy(r.pl)} r="4.5" fill={`var(--d${d})`} stroke="var(--surface)" strokeWidth="2" />
                          <circle cx={sx(r.p)} cy={sy(r.pl)} r="12" fill="transparent" onMouseEnter={() => setHover({ d, r, x: sx(r.p), y: sy(r.pl) })} />
                        </g>
                      ))}
                      <text x={W - R + 8} y={sy(last.pl) + 4} fontSize="12" fill="var(--ink)" className="mono">d = {d}</text>
                    </g>
                  );
                })}
              </svg>
              {hover && (
                <div className="chart-tip" style={{ left: `${(hover.x / W) * 100}%`, top: `${(hover.y / H) * 100}%` }}>
                  <span className="mono">d = {hover.d} · p = {hover.r.p}</span>
                  <span className="mono">P_L = {hover.r.pl.toFixed(4)} ± {hover.r.err.toFixed(4)}</span>
                </div>
              )}
            </div>
          )}
          <div className="chart-legend">
            {DS.map((d) => <span key={d}><span className="lg" style={{ background: `var(--d${d})` }} />distance {d} · {Number(d) ** 2} data qubits</span>)}
          </div>
        </section>

        <aside className="side loom-side">
          <div className="card readout">
            <span className="label">Pick a physical error rate</span>
            <div className="slider">
              <label htmlFor="p-pick"><span>p</span><span className="mono">{ps[idx]}</span></label>
              <input id="p-pick" type="range" min={0} max={ps.length - 1} step={1} value={idx} onChange={(e) => { setPi(Number(e.target.value)); play("tap"); }} />
            </div>
            <table className="aer-table">
              <tbody>
                {at.map(({ d, r }) => (
                  <tr key={d}><th scope="row"><span className="lg" style={{ background: `var(--d${d})`, marginRight: 8, verticalAlign: "middle" }} />d = {d}</th><td className="mono">{r.pl.toFixed(4)}</td></tr>
                ))}
              </tbody>
            </table>
            <div className={`verdict ${better ? "ok" : "bad"}`} style={{ padding: "12px 14px", borderRadius: 14, fontSize: 14, lineHeight: 1.5, background: better ? "color-mix(in srgb, var(--ok) 12%, var(--surface))" : "color-mix(in srgb, var(--error) 12%, var(--surface))" }}>
              {better
                ? `Below threshold. Going from 9 to 49 data qubits cuts the logical error rate by ${(at[0].r.pl / Math.max(at[2].r.pl, 1e-6)).toFixed(1)}×.`
                : "Above threshold. The biggest code is the worst one here. More qubits cannot save hardware this noisy."}
            </div>
          </div>
          <div className="card computed">
            <span className="label">How this is computed</span>
            <p>{m.noise} {m.source}. Error bars are one standard deviation.</p>
            <p>Threshold estimate between p = {cross.below} and {cross.above}, read from the data with no fitting.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
