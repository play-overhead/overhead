import { useState } from "react";
import { Primer } from "./Primer";
import { Histogram, NumberLine, Slider, Stat, useShots } from "./widgets";
import { Term } from "../../components/Term";

function OneQubit() {
  const [p, setP] = useState(0.1);
  const s = useShots(11);
  // |0> measured in Z: ideal outcome +1 every time. A bit flip with probability p turns it into -1.
  return (
    <>
      <div className="control-row">
        <Slider label="Chance of a bit flip before readout" value={p} min={0} max={0.4} step={0.01} onChange={(v) => { setP(v); s.reset(); }} fmt={(v) => v.toFixed(2)} />
        <button className="btn btn-primary" onClick={() => s.take(100, 1 - p)}>Take 100 shots</button>
        <button className="btn" onClick={() => s.take(1000, 1 - p)}>Take 1,000</button>
      </div>
      <Histogram plus={s.plus} minus={s.minus} labels={["reads 0", "reads 1"]} />
      <div className="stats">
        <Stat k="shots" v={s.n.toLocaleString("en-US")} />
        <Stat k="measured ⟨Z⟩" v={s.n ? s.mean.toFixed(3) : "0.---"} />
        <Stat k="ideal ⟨Z⟩" v="1.000" />
        <Stat k="noisy prediction 1 − 2p" v={(1 - 2 * p).toFixed(3)} />
      </div>
      <NumberLine marks={[{ v: 1, label: "ideal", color: "var(--ok)" }, { v: 1 - 2 * p, label: "noisy", color: "var(--shots)" }]} est={s.n ? { v: s.mean, se: s.se } : undefined} />
    </>
  );
}

const CURRENCIES = [
  { k: "Shots", c: "var(--shots)", who: "Mitigation and detection", how: "Run more times. Mitigation needs extra shots to undo noise on average; detection throws flagged shots away." },
  { k: "Time", c: "var(--time)", who: "Detection and correction", how: "Deeper circuits and repeated rounds of checks. Every extra layer is more chance for noise." },
  { k: "Qubits", c: "var(--qubits)", who: "Detection and correction", how: "Ancillas for checks, and many physical qubits per logical one. A distance 5 surface code uses 49." },
];

function ThreeWays() {
  const [open, setOpen] = useState(0);
  return (
    <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
      {CURRENCIES.map((c, i) => (
        <button key={c.k} className="stat" style={{ textAlign: "left", border: open === i ? "2px solid var(--ink)" : "2px solid transparent", cursor: "pointer" }} onClick={() => setOpen(i)} aria-pressed={open === i}>
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}><span className="dot" style={{ background: c.c, width: 12, height: 12, borderRadius: 6 }} /><span className="v" style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}>{c.k}</span></span>
          <span className="k">{c.who}</span>
          {open === i && <span style={{ fontSize: 14, lineHeight: 1.5, color: "var(--ink-2)" }}>{c.how}</span>}
        </button>
      ))}
    </div>
  );
}

export function P0() {
  return (
    <Primer
      id="learn-p0"
      code="P0"
      name="Noise is a tax"
      next={{ label: "Next primer: Paulis and parity", to: "/learn/p1" }}
      steps={[
        {
          title: "One qubit, many shots.",
          lede: <p style={{ margin: 0 }}>A qubit prepared in |0⟩ should read 0 every time. Add a little noise and take shots. The average, the <Term id="expectation">expectation value</Term>, drifts away from the truth.</p>,
          body: <OneQubit />,
          aside: (
            <>
              <span className="label">What to notice</span>
              <h2>The bias does not go away.</h2>
              <p>More shots make the measured average steadier. They do not move it back to 1. Noise changed the answer itself.</p>
              <div className="formula">⟨Z⟩ = 1 − 2p</div>
            </>
          ),
        },
        {
          title: "Three ways to pay for a better answer.",
          lede: <p style={{ margin: 0 }}>Every fix for noise costs something. In this game you pay in one of three currencies. Tap each one.</p>,
          body: <ThreeWays />,
          aside: (
            <>
              <span className="label">The ledger</span>
              <h2>Your ledger tracks all three.</h2>
              <p>Every level shows what you spent. The best players get the right answer and spend the least.</p>
            </>
          ),
        },
        {
          title: "Detection, mitigation, correction.",
          lede: <p style={{ margin: 0 }}>Three different promises. Keep them straight and the rest of the game makes sense.</p>,
          body: (
            <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <div className="stat"><span className="v" style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}>Detection</span><span style={{ fontSize: 14, lineHeight: 1.5 }}>Notices that something went wrong, then throws that shot away. Never fixes it.</span></div>
              <div className="stat"><span className="v" style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}>Mitigation</span><span style={{ fontSize: 14, lineHeight: 1.5 }}>Repairs the average after the fact. Every single shot is still noisy.</span></div>
              <div className="stat"><span className="v" style={{ fontFamily: "var(--font-sans)", fontWeight: 600 }}>Correction</span><span style={{ fontSize: 14, lineHeight: 1.5 }}>Finds and undoes errors while the computation runs. The only road to large, reliable machines.</span></div>
            </div>
          ),
        },
      ]}
    />
  );
}
