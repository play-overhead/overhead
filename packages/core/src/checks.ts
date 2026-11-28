import { type Circuit, type Gate, conjugate } from "./circuit";
import { type Pauli, type PauliChar, at, clone, identity, isIdentity, support, toString } from "./pauli";

/**
 * Spacetime Pauli checks (Martiel and Javadi-Abhari, arXiv:2504.15725).
 * A check is an ancilla prepared in |+>, a controlled Pauli P_start before op `start`,
 * a controlled Pauli P_end after op `end - 1`, and an X-basis readout of the ancilla.
 * It is valid when P_end = U P_start U† (up to sign), with U the ops in [start, end).
 * Then, with no errors, the ancilla always returns the same outcome.
 */
export interface CheckSpec {
  ancilla: number;
  start: number;
  end: number;
  pauli: Pauli; // P_start on all n qubits; must be identity on every ancilla
}

export type PropagationResult =
  | { ok: true; end: Pauli; trace: Pauli[] }
  | { ok: false; reason: "non-clifford" | "ancilla-collision" | "empty"; at: number; trace: Pauli[] };

/**
 * Propagate P through ops [start, end). `trace[k]` is the Pauli after op start + k.
 * Fails if a T gate meets an X or Y component, or if the Pauli picks up a component
 * on an existing check ancilla (the new check would collide with an old one).
 */
export function propagate(c: Circuit, p: Pauli, start: number, end: number, ancillas: number[] = []): PropagationResult {
  const cur = clone(p);
  const trace: Pauli[] = [];
  if (isIdentity(p)) return { ok: false, reason: "empty", at: start, trace };
  for (let i = start; i < end; i++) {
    const ok = conjugate(cur, c.ops[i]);
    if (!ok) return { ok: false, reason: "non-clifford", at: i, trace };
    trace.push(clone(cur));
  }
  for (const a of ancillas) {
    if (cur.x[a] || cur.z[a]) return { ok: false, reason: "ancilla-collision", at: end - 1, trace };
  }
  return { ok: true, end: cur, trace };
}

function controlledOps(ancilla: number, p: Pauli): Gate[] {
  return support(p).map((q) => ({ kind: "CP" as const, c: ancilla, t: q, p: at(p, q) as Exclude<PauliChar, "I"> }));
}

export interface CheckedCircuit {
  circuit: Circuit;
  checks: { ancilla: number; start: Pauli; end: Pauli; label: string; openOnInput: boolean; gates: number }[];
}

/**
 * Insert checks into a payload circuit. Checks are applied in order; each one is
 * propagated through the circuit as it stands, including earlier checks.
 * Throws with a readable reason if a check is invalid.
 */
export function addChecks(payload: Circuit, specs: CheckSpec[]): CheckedCircuit {
  let circuit: Circuit = { n: payload.n, ops: payload.ops.slice() };
  // Track where each original op index now lives as ops are inserted.
  let index = payload.ops.map((_, i) => i);
  const placed: number[] = [];
  const checks: CheckedCircuit["checks"] = [];
  for (const s of specs) {
    const startPos = s.start < index.length ? index[s.start] : circuit.ops.length;
    const endPos = s.end - 1 < index.length && s.end > 0 ? index[s.end - 1] + 1 : s.end <= 0 ? 0 : circuit.ops.length;
    const r = propagate(circuit, s.pauli, startPos, endPos, placed);
    if (!r.ok) throw new Error(`Invalid check on ancilla ${s.ancilla}: ${r.reason} at op ${r.at}`);
    // A check that opens on the input |0...0> with a Z-type Pauli needs no opening gates:
    // Z|0> = |0>, so the controlled Z string acts as the identity there.
    const zOnly = s.pauli.x.every((b) => b === 0);
    const openOnInput = startPos === 0 && zOnly;
    const pre = openOnInput ? [] : controlledOps(s.ancilla, s.pauli);
    const post = controlledOps(s.ancilla, r.end);
    const ops = [...circuit.ops.slice(0, startPos), ...pre, ...circuit.ops.slice(startPos, endPos), ...post, ...circuit.ops.slice(endPos)];
    index = index.map((i) => (i >= endPos ? i + pre.length + post.length : i >= startPos ? i + pre.length : i));
    circuit = { n: circuit.n, ops };
    placed.push(s.ancilla);
    checks.push({
      ancilla: s.ancilla,
      start: s.pauli,
      end: r.end,
      label: `${toString(s.pauli, false)} -> ${toString(r.end)}`,
      openOnInput,
      gates: pre.length + post.length,
    });
  }
  return { circuit, checks };
}

/**
 * Independent validity test on a finished circuit: the ancilla starts in |+>, stabilized by X_a.
 * A correct check returns X_a to X_a alone (up to sign) after its closing gates, so the ancilla's
 * X readout is deterministic. Any leftover data component means the check is broken.
 */
export function checkIsDeterministic(c: Circuit, ancilla: number, inputZ?: Pauli): boolean {
  const p = identity(c.n);
  p.x[ancilla] = 1;
  // For a check that opens on the input, X_a times its Z string stabilizes |+>|0...0>.
  if (inputZ) for (let q = 0; q < c.n; q++) p.z[q] ^= inputZ.z[q];
  for (const g of c.ops) if (!conjugate(p, g)) return false;
  for (let q = 0; q < c.n; q++) {
    if (q === ancilla) {
      if (p.x[q] !== 1 || p.z[q] !== 0) return false;
    } else if (p.x[q] || p.z[q]) return false;
  }
  return true;
}
