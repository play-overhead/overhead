import { useMemo, useState } from "react";
import { type Gate, type PauliChar, at, conjugate, parse, toString } from "@overhead/core";
import { Primer } from "./Primer";
import { Term } from "../../components/Term";
import { play } from "../../lib/sound";

type P = Exclude<PauliChar, "I">;

function ErrorKinds() {
  const [err, setErr] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const apply = (p: P) => {
    play("place");
    setErr((e) => ({ x: e.x ^ (p === "X" || p === "Y" ? 1 : 0), z: e.z ^ (p === "Z" || p === "Y" ? 1 : 0) }));
  };
  const name = err.x ? (err.z ? "Y" : "X") : err.z ? "Z" : "I";
  return (
    <>
      <div className="control-row">
        {(["X", "Y", "Z"] as P[]).map((p) => (
          <button key={p} className={`pbtn ${p}`} onClick={() => apply(p)}>Apply {p}</button>
        ))}
        <button className="btn" onClick={() => { setErr({ x: 0, z: 0 }); play("tap"); }}>Reset</button>
      </div>
      <div className="stats">
        <div className="stat"><span className="k">Net error so far</span><span className="v">{name}</span></div>
        <div className="stat"><span className="k">Start in |0⟩, read in the 0/1 basis</span><span className="v">{err.x ? "reads 1" : "reads 0"}</span></div>
        <div className="stat"><span className="k">Start in |+⟩, read in the +/− basis</span><span className="v">{err.z ? "reads −" : "reads +"}</span></div>
      </div>
      <div className="try">X flips bits. Z flips signs, which a 0/1 readout cannot see at all. Y does both. Apply X twice and it undoes itself.</div>
    </>
  );
}

const GATES: { label: string; g: Gate; two: boolean }[] = [
  { label: "H", g: { kind: "H", q: 0 }, two: false },
  { label: "S", g: { kind: "S", q: 0 }, two: false },
  { label: "CNOT", g: { kind: "CX", c: 0, t: 1 }, two: true },
];

function chip(c: string, key: number) {
  const color = c === "X" ? "var(--pauli-x)" : c === "Y" ? "var(--pauli-y)" : c === "Z" ? "var(--pauli-z)" : "var(--surface-sunk)";
  return (
    <span key={key} style={{ width: 44, height: 44, borderRadius: 22, background: color, color: c === "I" ? "var(--muted)" : "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 600 }}>
      {c}
    </span>
  );
}

function GateRewrite() {
  const [inp, setInp] = useState<[PauliChar, PauliChar]>(["X", "I"]);
  const [gi, setGi] = useState(2);
  const out = useMemo(() => {
    const p = parse(inp.join(""));
    conjugate(p, GATES[gi].g);
    return p;
  }, [inp, gi]);
  const cycle = (q: 0 | 1) => {
    const order: PauliChar[] = ["I", "X", "Y", "Z"];
    const next = [...inp] as [PauliChar, PauliChar];
    next[q] = order[(order.indexOf(inp[q]) + 1) % 4];
    if (next[0] === "I" && next[1] === "I") next[q] = "X";
    setInp(next);
    play("tap");
  };
  return (
    <>
      <div className="control-row">
        <span className="muted" style={{ fontSize: 14 }}>Gate</span>
        {GATES.map((g, i) => (
          <button key={g.label} className="gate-btn" aria-pressed={gi === i} onClick={() => { setGi(i); play("tap"); }}>{g.label}</button>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="label">Before · tap to change</span>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" style={{ padding: 0, width: 56, height: 56 }} aria-label={`q0 is ${inp[0]}, tap to change`} onClick={() => cycle(0)}>{chip(inp[0], 0)}</button>
            <button className="btn" style={{ padding: 0, width: 56, height: 56 }} aria-label={`q1 is ${inp[1]}, tap to change`} onClick={() => cycle(1)}>{chip(inp[1], 1)}</button>
          </div>
          <span className="mono small muted">q0 · q1</span>
        </div>
        <span className="mono" style={{ fontSize: 22 }}>→ {GATES[gi].label} →</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="label">After</span>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {out.sign ? <span className="mono" style={{ fontSize: 22 }}>−</span> : null}
            {chip(at(out, 0), 0)}{chip(at(out, 1), 1)}
          </div>
          <span className="mono small muted">{toString(out)}</span>
        </div>
      </div>
      <div className="try">
        {GATES[gi].label === "CNOT"
          ? "An X on the control copies onto the target. A Z on the target copies back onto the control. Errors spread through entangling gates."
          : GATES[gi].label === "H"
            ? "H swaps X and Z. A bit flip before H is a phase flip after it."
            : "S turns X into Y and leaves Z alone."}
        {" "}These rules are exact for every <Term id="clifford">Clifford gate</Term>. That is what lets a check follow an error through a circuit.
      </div>
    </>
  );
}

function Parity() {
  const [bits, setBits] = useState([0, 0]);
  const parity = bits[0] ^ bits[1];
  return (
    <>
      <div className="control-row" style={{ gap: 24 }}>
        {bits.map((b, q) => (
          <button key={q} className={`qtile ${b ? "flipped" : ""}`} aria-label={`q${q}, ${b ? "flipped" : "not flipped"}. Tap to apply X.`} onClick={() => { const n = [...bits]; n[q] ^= 1; setBits(n); play(n[0] ^ n[1] ? "detect" : "place"); }}>
            q{q}
          </button>
        ))}
        <span className={`check-pill ${parity ? "lit" : ""}`}>Z₀Z₁ reads {parity ? "1" : "0"}</span>
      </div>
      <div className="try">
        Tap a qubit to put an X error on it. The check only answers one question: do these two agree? Flip both and it reads 0 again. It never tells you either value on its own, so it does not disturb the data.
      </div>
    </>
  );
}

export function P1() {
  return (
    <Primer
      id="learn-p1"
      code="P1"
      name="Paulis and parity"
      next={{ label: "Play: The Check Loom", to: "/play/loom/1" }}
      steps={[
        {
          title: "Three ways to be wrong.",
          lede: <p style={{ margin: 0 }}>Most noise can be described as random <Term id="pauli">Pauli</Term> errors: X, Y or Z hitting a qubit. Try each one.</p>,
          body: <ErrorKinds />,
        },
        {
          title: "Gates rewrite errors.",
          lede: <p style={{ margin: 0 }}>An error that happens early does not stay put. Each gate turns it into another Pauli. Pick a gate and an error.</p>,
          body: <GateRewrite />,
          aside: (
            <>
              <span className="label">The rule</span>
              <h2>U P U†</h2>
              <p>An error P before a gate U acts like the error U P U† after it. You will see this as a coloured thread in the Check Loom.</p>
            </>
          ),
        },
        {
          title: "Ask about errors without looking.",
          lede: <p style={{ margin: 0 }}>A parity check compares qubits without reading them. That is the trick behind every detection and correction scheme.</p>,
          body: <Parity />,
          aside: (
            <>
              <span className="label">Next</span>
              <h2>Checks in time</h2>
              <p>In the Check Loom a check compares the circuit with itself at two moments. If anything went wrong in between, it fires.</p>
            </>
          ),
        },
      ]}
    />
  );
}
