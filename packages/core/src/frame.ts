import { type Circuit, conjugate, conjugateFrame, isClifford, isTwoQubit, qubitsOf } from "./circuit";
import { type Pauli, commutes, identity, single } from "./pauli";
import { type Rng, makeRng } from "./rng";

/**
 * Noise model: uniform depolarizing after every gate, as in the qiskit-paulice tutorial.
 * One qubit gates: with probability p1, one of X, Y, Z uniformly.
 * Two qubit gates (including each controlled Pauli of a check): with probability p2,
 * one of the 15 non-identity two qubit Paulis uniformly.
 * Check readout: flipped with probability pm.
 */
export interface Noise {
  p1: number;
  p2: number;
  pm: number;
}

export interface SampleConfig {
  data: number[];
  ancillas: number[];
  noise: Noise;
  shots: number;
  seed?: number;
}

export interface SampleResult {
  shots: number;
  kept: number;
  acceptance: number;
  /** Fidelity of the data state over all shots (no post-selection). */
  fidelityAll: number;
  /** Fidelity over shots where every check read its noiseless value. */
  fidelityKept: number;
  /** How often each check fired, in ancilla order. */
  fired: number[];
}

/** Stabilizer generators of the ideal output state U|0...0>, restricted to data qubits. */
export function outputStabilizers(c: Circuit, data: number[]): Pauli[] {
  const ops = c.ops.filter((g) => g.kind !== "CP");
  return data.map((q) => {
    const p = single(c.n, q, "Z");
    for (const g of ops) if (!conjugate(p, g)) throw new Error("outputStabilizers needs a Clifford circuit");
    return p;
  });
}

function depolarize1(frame: Pauli, q: number, p: number, rng: Rng) {
  if (rng() >= p) return;
  const k = 1 + Math.floor(rng() * 3); // 1 X, 2 Y, 3 Z
  frame.x[q] ^= k === 1 || k === 2 ? 1 : 0;
  frame.z[q] ^= k === 2 || k === 3 ? 1 : 0;
}

function depolarize2(frame: Pauli, a: number, b: number, p: number, rng: Rng) {
  if (rng() >= p) return;
  const k = 1 + Math.floor(rng() * 15); // 1..15 encodes (Pa, Pb) != (I, I)
  const pa = k >> 2, pb = k & 3; // 0 I, 1 X, 2 Y, 3 Z
  frame.x[a] ^= pa === 1 || pa === 2 ? 1 : 0;
  frame.z[a] ^= pa === 2 || pa === 3 ? 1 : 0;
  frame.x[b] ^= pb === 1 || pb === 2 ? 1 : 0;
  frame.z[b] ^= pb === 2 || pb === 3 ? 1 : 0;
}

/**
 * Exact Pauli frame sampling for a noisy Clifford circuit.
 * A shot keeps a frame E of accumulated errors. The data state is U|0> exactly when
 * E (on data) commutes with every output stabilizer; otherwise it is orthogonal to it.
 * So the fidelity estimate is the fraction of shots whose frame commutes with all generators.
 */
export function sample(c: Circuit, cfg: SampleConfig): SampleResult {
  if (!c.ops.every(isClifford)) throw new Error("Frame sampling needs a Clifford circuit");
  const rng = makeRng(cfg.seed ?? 1);
  const stabs = outputStabilizers(c, cfg.data).map((s) => {
    // Restrict to data qubits so ancilla components never matter.
    const r = identity(c.n);
    for (const q of cfg.data) {
      r.x[q] = s.x[q];
      r.z[q] = s.z[q];
    }
    return r;
  });
  const { p1, p2, pm } = cfg.noise;
  let kept = 0, goodAll = 0, goodKept = 0;
  const fired = new Array(cfg.ancillas.length).fill(0);
  const frame = identity(c.n);
  const dataFrame = identity(c.n);

  for (let s = 0; s < cfg.shots; s++) {
    frame.x.fill(0);
    frame.z.fill(0);
    for (const g of c.ops) {
      conjugateFrame(frame, g);
      if (isTwoQubit(g)) {
        const [a, b] = qubitsOf(g);
        depolarize2(frame, a, b, p2, rng);
      } else depolarize1(frame, qubitsOf(g)[0], p1, rng);
    }
    // Ancillas are measured in the X basis: a Z component flips the outcome.
    let ok = true;
    cfg.ancillas.forEach((a, i) => {
      const flip = frame.z[a] ^ (rng() < pm ? 1 : 0);
      if (flip) {
        fired[i]++;
        ok = false;
      }
    });
    dataFrame.x.fill(0);
    dataFrame.z.fill(0);
    for (const q of cfg.data) {
      dataFrame.x[q] = frame.x[q];
      dataFrame.z[q] = frame.z[q];
    }
    const good = stabs.every((st) => commutes(st, dataFrame));
    if (good) goodAll++;
    if (ok) {
      kept++;
      if (good) goodKept++;
    }
  }
  return {
    shots: cfg.shots,
    kept,
    acceptance: kept / cfg.shots,
    fidelityAll: goodAll / cfg.shots,
    fidelityKept: kept ? goodKept / kept : 0,
    fired,
  };
}
