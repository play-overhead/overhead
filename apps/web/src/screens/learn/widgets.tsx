import { useMemo, useRef, useState } from "react";
import { makeRng } from "@overhead/core";
import { play } from "../../lib/sound";

/** Running tally of +1 / -1 shots with a two bar histogram. */
export function useShots(seed: number) {
  const rng = useRef(makeRng(seed));
  const [plus, setPlus] = useState(0);
  const [minus, setMinus] = useState(0);
  const take = (n: number, pPlus: number) => {
    let a = 0;
    for (let i = 0; i < n; i++) if (rng.current() < pPlus) a++;
    setPlus((v) => v + a);
    setMinus((v) => v + (n - a));
    play("discard");
  };
  const reset = () => {
    setPlus(0);
    setMinus(0);
  };
  const n = plus + minus;
  const mean = n ? (plus - minus) / n : 0;
  const se = n > 1 ? Math.sqrt(Math.max(0, 1 - mean * mean) / n) : 0;
  return { plus, minus, n, mean, se, take, reset };
}

export function Histogram({ plus, minus, labels = ["+1", "-1"] }: { plus: number; minus: number; labels?: [string, string] }) {
  const max = Math.max(1, plus, minus);
  const bar = (v: number, color: string, label: string) => (
    <div className="hist-col">
      <span className="mono small">{v.toLocaleString("en-US")}</span>
      <div className="hist-track"><div className="hist-bar" style={{ height: `${(v / max) * 100}%`, background: color }} /></div>
      <span className="mono">{label}</span>
    </div>
  );
  return (
    <div className="hist" role="img" aria-label={`${plus} shots read ${labels[0]}, ${minus} read ${labels[1]}`}>
      {bar(plus, "var(--accent)", labels[0])}
      {bar(minus, "var(--shots)", labels[1])}
    </div>
  );
}

/** A number line from -1 to 1 with markers and an optional error bar. */
export function NumberLine({ marks, est }: { marks: { v: number; label: string; color: string }[]; est?: { v: number; se: number } }) {
  const x = (v: number) => 20 + ((v + 1) / 2) * 560;
  return (
    <svg viewBox="0 0 600 96" style={{ width: "100%", height: "auto" }} role="img" aria-label="Number line from minus one to one">
      <line x1="20" x2="580" y1="56" y2="56" stroke="var(--line-strong)" strokeWidth="2" />
      {[-1, -0.5, 0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1="50" y2="62" stroke="var(--line-strong)" strokeWidth="2" />
          <text x={x(t)} y="84" textAnchor="middle" fontSize="12" fill="var(--muted)" className="mono">{t}</text>
        </g>
      ))}
      {marks.map((m) => (
        <g key={m.label}>
          <line x1={x(m.v)} x2={x(m.v)} y1="22" y2="66" stroke={m.color} strokeWidth="2" strokeDasharray="4 4" />
          <text x={x(m.v)} y="16" textAnchor="middle" fontSize="12" fill={m.color} className="mono">{m.label}</text>
        </g>
      ))}
      {est && (
        <g>
          <line x1={x(est.v - 2 * est.se)} x2={x(est.v + 2 * est.se)} y1="56" y2="56" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
          <circle cx={x(est.v)} cy="56" r="8" fill="var(--ink)" />
        </g>
      )}
    </svg>
  );
}

export function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  const id = useMemo(() => `s${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <div className="slider">
      <label htmlFor={id}><span>{label}</span><span className="mono">{fmt ? fmt(value) : value}</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="stat"><span className="v">{v}</span><span className="k">{k}</span></div>
  );
}
