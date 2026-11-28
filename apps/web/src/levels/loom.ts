import type { Circuit, Gate, Noise } from "@overhead/core";

export interface LoomLevel {
  id: string;
  number: string;
  title: string;
  /** One sentence shown above the circuit. */
  goal: string;
  /** Short intro paragraph shown before play. */
  intro: string;
  dataQubits: number;
  ancillaBudget: number;
  ops: Gate[];
  noise: Noise;
  shots: number;
  /** Pass and medal thresholds on post-selected fidelity. null: the goal is structural. */
  target: { pass: number; silver: number; gold: number } | null;
  structural?: "any-valid" | "cross-t";
  glossary: string[];
  debrief: { did: string; cost: string; real: string };
}

const L2_OPS: Gate[] = [
  { kind: "H", q: 0 },
  { kind: "CX", c: 0, t: 1 },
  { kind: "H", q: 2 },
  { kind: "CX", c: 1, t: 2 },
  { kind: "S", q: 1 },
  { kind: "CX", c: 2, t: 3 },
  { kind: "H", q: 0 },
  { kind: "CX", c: 3, t: 0 },
  { kind: "S", q: 3 },
  { kind: "CX", c: 1, t: 3 },
];

/** The same circuit with one T gate on q1, right after its S gate. */
const L3_OPS: Gate[] = [...L2_OPS.slice(0, 5), { kind: "T", q: 1 }, ...L2_OPS.slice(5)];

export const NOISE_L2: Noise = { p1: 0.002, p2: 0.015, pm: 0.01 };

export const LOOM_LEVELS: LoomLevel[] = [
  {
    id: "loom-1",
    number: "1.1",
    title: "Thread one check",
    goal: "Open a check on any wire, close it two or more gates later, then run.",
    intro:
      "A check asks the circuit a question at two moments in time. Watch the thread: each gate rewrites the Pauli as it passes. With no noise, a correct check never fires.",
    dataQubits: 3,
    ancillaBudget: 1,
    ops: [
      { kind: "H", q: 0 },
      { kind: "CX", c: 0, t: 1 },
      { kind: "S", q: 1 },
      { kind: "CX", c: 1, t: 2 },
      { kind: "H", q: 2 },
    ],
    noise: { p1: 0, p2: 0, pm: 0 },
    shots: 1000,
    target: null,
    structural: "any-valid",
    glossary: ["pauli", "clifford", "spacetime-check"],
    debrief: {
      did: "You built a check that the circuit itself keeps true at every moment.",
      cost: "One ancilla and a few extra two qubit gates. No shots lost: there was no noise to catch.",
      real: "qiskit-paulice finds checks like this automatically and fits them to the chip's wiring.",
    },
  },
  {
    id: "loom-2",
    number: "1.2",
    title: "Catch more than you cost",
    goal: "Reach 0.950 fidelity after post-selection, with at most two checks.",
    intro:
      "Now the gates are noisy, and so are your checks. A check only pays off if it catches more errors than its own gates add. Most placements make things worse. Find the ones that do not.",
    dataQubits: 4,
    ancillaBudget: 2,
    ops: L2_OPS,
    noise: NOISE_L2,
    shots: 8000,
    target: { pass: 0.95, silver: 0.955, gold: 0.96 },
    glossary: ["post-selection", "spacetime-check"],
    debrief: {
      did: "You placed checks that flag errors so you can throw those shots away.",
      cost: "Extra qubits, a little depth, and every discarded shot. Detection never fixes an error.",
      real: "On IBM hardware, Paulice checks raise the fidelity of sampled Clifford circuits the same way, at a small qubit overhead.",
    },
  },
  {
    id: "loom-3",
    number: "1.3",
    title: "The T snag",
    goal: "One T gate sits on q1. Build a check whose thread passes it and closes after it.",
    intro:
      "A T gate is not Clifford. A Z passes through it unchanged, but an X or a Y comes out as a mix of Paulis, and a Pauli check cannot follow it. Watch for the snag.",
    dataQubits: 4,
    ancillaBudget: 2,
    ops: L3_OPS,
    noise: NOISE_L2,
    shots: 8000,
    target: null,
    structural: "cross-t",
    glossary: ["t-gate", "clifford", "magic-state"],
    debrief: {
      did: "You found a check that survives a T gate: its thread is I or Z on that qubit at that moment.",
      cost: "Fewer usable checks. Every T gate cuts off part of the circuit from Pauli checks.",
      real: "This is why spacetime codes target Clifford heavy circuits, and why T gates are the expensive part of fault tolerance.",
    },
  },
];

export function payloadCircuit(level: LoomLevel): Circuit {
  return { n: level.dataQubits + level.ancillaBudget, ops: level.ops };
}
