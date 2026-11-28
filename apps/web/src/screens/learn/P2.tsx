import { useState } from "react";
import { Primer } from "./Primer";
import { Histogram, NumberLine, Slider, Stat, useShots } from "./widgets";
import { Term } from "../../components/Term";

const IDEAL = 0.6; // ideal <Z>: the +1 outcome has probability 0.8

function Averages({ noisy }: { noisy: boolean }) {
  const [lam, setLam] = useState(noisy ? 0.3 : 0);
  const s = useShots(noisy ? 23 : 17);
  const m = (1 - lam) * IDEAL; // global depolarizing shrinks every Pauli expectation by (1 - lambda)
  const pPlus = (1 + m) / 2;
  return (
    <>
      <div className="control-row">
        {noisy && <Slider label="Noise strength λ" value={lam} min={0} max={0.6} step={0.05} onChange={(v) => { setLam(v); s.reset(); }} fmt={(v) => v.toFixed(2)} />}
        <button className="btn btn-primary" onClick={() => s.take(100, pPlus)}>Take 100 shots</button>
        <button className="btn" onClick={() => s.take(2000, pPlus)}>Take 2,000</button>
        <button className="btn" onClick={() => s.reset()}>Reset</button>
      </div>
      <Histogram plus={s.plus} minus={s.minus} />
      <div className="stats">
        <Stat k="shots" v={s.n.toLocaleString("en-US")} />
        <Stat k="average" v={s.n ? s.mean.toFixed(3) : "0.---"} />
        <Stat k="error bar (2σ)" v={s.n > 1 ? `± ${(2 * s.se).toFixed(3)}` : "±-.---"} />
        <Stat k="ideal value" v={IDEAL.toFixed(3)} />
      </div>
      <NumberLine
        marks={[{ v: IDEAL, label: "ideal", color: "var(--ok)" }, ...(noisy && lam > 0 ? [{ v: m, label: "noisy", color: "var(--shots)" }] : [])]}
        est={s.n ? { v: s.mean, se: s.se } : undefined}
      />
    </>
  );
}

function ShotBill() {
  const [sum, setSum] = useState(0.25);
  const gamma = Math.exp(2 * sum);
  const g2 = gamma * gamma;
  const base = 10000; // shots for a ±0.01 error bar on an observable with variance about 1
  return (
    <>
      <Slider label="Total learned noise Σλ in the circuit" value={sum} min={0} max={2} step={0.05} onChange={setSum} fmt={(v) => v.toFixed(2)} />
      <div className="stats">
        <Stat k="γ = exp(2Σλ)" v={gamma.toFixed(2)} />
        <Stat k="shot overhead γ²" v={`×${g2 < 1000 ? g2.toFixed(1) : g2.toExponential(1)}`} />
        <Stat k="shots for ±0.01" v={Math.round(base * g2).toLocaleString("en-US")} />
      </div>
      <div className="try">
        Probabilistic error cancellation removes the bias exactly, but the shot bill grows exponentially with the total noise. Double the circuit and you square the overhead. This is why bigger circuits need smarter tricks, like shaded lightcones and propagated noise absorption.
      </div>
    </>
  );
}

export function P2() {
  return (
    <Primer
      id="learn-p2"
      code="P2"
      name="Averages, not answers"
      next={{ label: "Play: The Bias Bench", to: "/play/bench" }}
      steps={[
        {
          title: "Every shot is +1 or −1.",
          lede: <p style={{ margin: 0 }}>Measuring an observable gives one of two answers per shot. The number we want, the <Term id="expectation">expectation value</Term>, is their average.</p>,
          body: <Averages noisy={false} />,
          aside: (
            <>
              <span className="label">What to notice</span>
              <h2>The error bar shrinks like 1/√N.</h2>
              <p>Four times the shots halves the error bar. That is the honest cost of precision, even with perfect hardware.</p>
            </>
          ),
        },
        {
          title: "Noise moves the target.",
          lede: <p style={{ margin: 0 }}>Now add noise. Take thousands of shots and watch where the average settles.</p>,
          body: <Averages noisy />,
          aside: (
            <>
              <span className="label">The lesson</span>
              <h2>More shots, same bias.</h2>
              <p>Shots buy precision, not accuracy. Removing the bias is the job of error mitigation.</p>
              <div className="formula">⟨Z⟩noisy = (1 − λ) ⟨Z⟩ideal</div>
            </>
          ),
        },
        {
          title: "Mitigation pays in shots.",
          lede: <p style={{ margin: 0 }}>If you know the noise, you can cancel it on average. Slide the noise up and watch the bill.</p>,
          body: <ShotBill />,
          aside: (
            <>
              <span className="label">Field guide</span>
              <h2><Term id="pec">PEC</Term></h2>
              <p>The noise rates come from a learned <Term id="pauli-noise">Pauli Lindblad model</Term>, the same kind NoiseLearnerV3 measures on IBM hardware.</p>
            </>
          ),
        },
      ]}
    />
  );
}
