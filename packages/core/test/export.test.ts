/**
 * Exports the Check Loom circuits (with reference checks) for the Qiskit Aer verification run.
 * Run with OVERHEAD_EXPORT=1 to write python/data/loom_circuits.json.
 */
import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { type Circuit, type Gate, addChecks, parse, sample } from "../src";

const L2: Gate[] = [
  { kind: "H", q: 0 }, { kind: "CX", c: 0, t: 1 }, { kind: "H", q: 2 }, { kind: "CX", c: 1, t: 2 }, { kind: "S", q: 1 },
  { kind: "CX", c: 2, t: 3 }, { kind: "H", q: 0 }, { kind: "CX", c: 3, t: 0 }, { kind: "S", q: 3 }, { kind: "CX", c: 1, t: 3 },
];
const L3: Gate[] = [...L2.slice(0, 5), { kind: "T", q: 1 }, ...L2.slice(5)];
const noise = { p1: 0.002, p2: 0.015, pm: 0.01 };

it.runIf(process.env.OVERHEAD_EXPORT === "1")("export loom circuits", () => {
  const n = 6;
  const cases: Record<string, unknown>[] = [];
  const add = (name: string, ops: Gate[], checks: { s: number; e: number; p: string }[]) => {
    const payload: Circuit = { n, ops };
    const built = addChecks(payload, checks.map((c, i) => ({ ancilla: 4 + i, start: c.s, end: c.e, pauli: parse(c.p) })));
    const clifford = !ops.some((g) => g.kind === "T");
    const frame = clifford
      ? sample(built.circuit, { data: [0, 1, 2, 3], ancillas: checks.map((_, i) => 4 + i), noise, shots: 400000, seed: 99 })
      : null;
    cases.push({ name, n, data: [0, 1, 2, 3], ancillas: checks.map((_, i) => 4 + i), ops: built.circuit.ops, payload: ops, labels: built.checks.map((c) => c.label), frame });
  };
  add("L2 plain", L2, []);
  add("L2 best pair", L2, [{ s: 0, e: 10, p: "IZIIII" }, { s: 0, e: 10, p: "ZIIIII" }]);
  add("L2 same pair as L3", L2, [{ s: 0, e: 10, p: "IZIIII" }, { s: 0, e: 10, p: "IIIZII" }]);
  add("L3 plain", L3, []);
  // Checks that open on the input with Z and cross the T gate on q1 (both have I or Z on q1 there).
  add("L3 pair across T", L3, [{ s: 0, e: 11, p: "IZIIII" }, { s: 0, e: 11, p: "IIIZII" }]);
  add("L3 best pair", L3, [{ s: 0, e: 11, p: "IZIIII" }, { s: 0, e: 11, p: "IIZIII" }]);
  writeFileSync("python/data/loom_circuits.json", JSON.stringify({ noise, cases }, null, 1));
}, 120000);
