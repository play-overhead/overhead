import { Fragment, useMemo, useState } from "react";
import { isLogicalFailure, surfaceCode, syndrome } from "@overhead/core";
import { Primer } from "./Primer";
import { Term } from "../../components/Term";
import { play } from "../../lib/sound";

const TABLE: [string, string][] = [["0 0", "No error"], ["1 0", "Flip q0"], ["1 1", "Flip q1"], ["0 1", "Flip q2"]];

function Repetition({ hint }: { hint: string }) {
  const [bits, setBits] = useState([0, 0, 0]);
  const s = [bits[0] ^ bits[1], bits[1] ^ bits[2]];
  const key = `${s[0]} ${s[1]}`;
  const flips = bits.reduce((a, b) => a + b, 0);
  // Lookup decoder: fix the single qubit the syndrome points to, then check the logical value.
  const fix = key === "1 0" ? 0 : key === "1 1" ? 1 : key === "0 1" ? 2 : -1;
  const after = bits.map((b, q) => (q === fix ? b ^ 1 : b));
  const logicalFlipped = after.every((b) => b === 1);
  const toggle = (q: number) => {
    const n = [...bits];
    n[q] ^= 1;
    setBits(n);
    const ns = [n[0] ^ n[1], n[1] ^ n[2]];
    play(ns[0] || ns[1] ? "detect" : "place");
  };
  return (
    <>
      <div className="control-row" style={{ gap: 20, alignItems: "center" }}>
        {bits.map((b, q) => (
          <button key={q} className={`qtile ${b ? "flipped" : ""}`} aria-label={`q${q}, ${b ? "flipped" : "fine"}. Tap to apply X.`} onClick={() => toggle(q)}>q{q}</button>
        ))}
        <span className={`check-pill ${s[0] ? "lit" : ""}`}>Z₀Z₁ = {s[0]}</span>
        <span className={`check-pill ${s[1] ? "lit" : ""}`}>Z₁Z₂ = {s[1]}</span>
      </div>
      <div className="row" style={{ gap: 16 }}>
        <div className="syn-table" style={{ flex: "1 1 240px" }}>
          {TABLE.map(([k, v]) => (
            <Fragment key={k}><span className={`mono ${k === key ? "hit" : ""}`}>{k}</span><span className={k === key ? "hit" : ""}>{v}</span></Fragment>
          ))}
        </div>
        <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: 10 }}>
          {flips === 0 ? (
            <div className="verdict">{hint}</div>
          ) : logicalFlipped ? (
            <div className="verdict bad">The decoder followed the syndrome and finished the job for the error: all three qubits are now flipped. That is a logical error.</div>
          ) : (
            <div className="verdict ok">The syndrome points at the right qubit. One fix and the encoded bit is safe.</div>
          )}
        </div>
      </div>
    </>
  );
}

function Plaquettes() {
  const code = useMemo(() => surfaceCode(3), []);
  const [err, setErr] = useState<Uint8Array>(() => new Uint8Array(9));
  const syn = syndrome(code, err, "X");
  const weight = err.reduce((a, b) => a + b, 0);
  const invisibleLogical = weight > 0 && syn.length === 0 && isLogicalFailure(code, err, "X");
  const invisibleStab = weight > 0 && syn.length === 0 && !invisibleLogical;
  const C = 92, O = 70;
  const px = (i: number) => O + i * C, py = (j: number) => O + j * C;
  const toggle = (q: number) => {
    const n = err.slice();
    n[q] ^= 1;
    setErr(n);
    play(syndrome(code, n, "X").length ? "detect" : "place");
  };
  return (
    <>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
        <svg viewBox="0 0 330 330" style={{ width: "min(100%, 340px)", height: "auto" }} role="group" aria-label="Distance 3 surface code">
          {code.checks.map((c) => {
            const lit = syn.includes(c.id);
            const fill = c.type === "X" ? "var(--pauli-x)" : "var(--pauli-z)";
            if (c.qubits.length === 4)
              return <rect key={c.id} x={px(c.i)} y={py(c.j)} width={C} height={C} fill={lit ? "var(--shots)" : fill} opacity={lit ? 0.85 : 0.18} />;
            // weight two half discs on the boundary
            const top = c.j === -1, bottom = c.j === 2, left = c.i === -1;
            const d = top
              ? `M${px(c.i)} ${py(0)} A ${C / 2} ${C / 2} 0 0 1 ${px(c.i + 1)} ${py(0)} Z`
              : bottom
                ? `M${px(c.i)} ${py(2)} A ${C / 2} ${C / 2} 0 0 0 ${px(c.i + 1)} ${py(2)} Z`
                : left
                  ? `M${px(0)} ${py(c.j)} A ${C / 2} ${C / 2} 0 0 0 ${px(0)} ${py(c.j + 1)} Z`
                  : `M${px(2)} ${py(c.j)} A ${C / 2} ${C / 2} 0 0 1 ${px(2)} ${py(c.j + 1)} Z`;
            return <path key={c.id} d={d} fill={lit ? "var(--shots)" : fill} opacity={lit ? 0.85 : 0.18} />;
          })}
          {Array.from({ length: 9 }, (_, q) => {
            const i = q % 3, j = Math.floor(q / 3);
            return (
              <g key={q} role="button" tabIndex={0} aria-label={`Data qubit ${q}, ${err[q] ? "has an X error" : "fine"}`} style={{ cursor: "pointer" }} onClick={() => toggle(q)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(q))}>
                <circle cx={px(i)} cy={py(j)} r="22" fill="transparent" />
                <circle cx={px(i)} cy={py(j)} r="13" fill={err[q] ? "var(--pauli-x)" : "var(--surface)"} stroke="var(--ink)" strokeWidth="2.5" />
                {err[q] ? <text x={px(i)} y={py(j) + 5} textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff">X</text> : null}
              </g>
            );
          })}
        </svg>
        <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: 12 }}>
          <span className="mono small muted">{weight} X {weight === 1 ? "error" : "errors"} · {syn.length} {syn.length === 1 ? "check" : "checks"} lit</span>
          {invisibleLogical ? (
            <div className="verdict bad">Every check is dark, yet the encoded qubit has flipped. A logical error: it takes at least 3 flips in a line from top to bottom. That is what distance 3 means.</div>
          ) : invisibleStab ? (
            <div className="verdict ok">Dark again, and harmless: you applied a stabilizer, which does nothing to the encoded qubit.</div>
          ) : (
            <div className="try">Tap data qubits to add X errors. Green tiles are Z checks: they light up when they see an odd number of X errors. Try to make an error that no check can see.</div>
          )}
          <button className="btn" onClick={() => { setErr(new Uint8Array(9)); play("tap"); }}>Clear errors</button>
        </div>
      </div>
    </>
  );
}

export function P3() {
  return (
    <Primer
      id="learn-p3"
      code="P3"
      name="Stabilizers and syndromes"
      next={{ label: "Play: The Lattice", to: "/play/lattice" }}
      steps={[
        {
          title: "Ask about the error without looking at the data.",
          lede: <p style={{ margin: 0 }}>Store one bit in three qubits. Two parity checks, the <Term id="stabilizer">stabilizers</Term>, tell you which qubit flipped without revealing the bit itself.</p>,
          body: <Repetition hint="Tap one qubit to flip it. The two checks form a syndrome that points straight at it." />,
          aside: (
            <>
              <span className="label">Field guide</span>
              <h2><Term id="syndrome">Syndrome</Term></h2>
              <p>The pattern of checks that fired. A decoder turns it into a correction.</p>
              <div className="formula">Z₀Z₁ |ψ⟩ = +|ψ⟩</div>
            </>
          ),
        },
        {
          title: "Two errors fool it.",
          lede: <p style={{ margin: 0 }}>Now flip two qubits. The syndrome still points somewhere, and the decoder trusts it.</p>,
          body: <Repetition hint="Flip two qubits and see what the lookup decoder does." />,
          aside: (
            <>
              <span className="label">Why bigger codes</span>
              <h2>More qubits, more errors survived.</h2>
              <p>A code of distance d corrects up to (d − 1) / 2 errors. Bigger codes only help if each qubit is good enough. That is the threshold.</p>
            </>
          ),
        },
        {
          title: "The surface code, in miniature.",
          lede: <p style={{ margin: 0 }}>Nine data qubits on a grid, eight checks on the tiles. This is a distance 3 <Term id="surface-code">surface code</Term>, the code IBM and Google use in their experiments.</p>,
          body: <Plaquettes />,
        },
      ]}
    />
  );
}
