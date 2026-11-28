import { describe, expect, it } from "vitest";
import { type Circuit, addChecks, checkIsDeterministic, parse, propagate, sample, toString } from "../src";

// The design's Level 2.3 circuit: H q0, CX 0-1, CX 1-2, S q2, H q3, CX 2-3. Qubit 4 is the ancilla.
const payload: Circuit = {
  n: 5,
  ops: [
    { kind: "H", q: 0 },
    { kind: "CX", c: 0, t: 1 },
    { kind: "CX", c: 1, t: 2 },
    { kind: "S", q: 2 },
    { kind: "H", q: 3 },
    { kind: "CX", c: 2, t: 3 },
  ],
};

describe("spacetime checks", () => {
  it("X on q0 after H becomes X0 X1 Y2 before the last CX", () => {
    const r = propagate(payload, parse("XIIII"), 1, 5);
    expect(r.ok).toBe(true);
    if (r.ok) expect(toString(r.end)).toBe("+XXYII");
  });

  it("a valid check never fires without noise", () => {
    const { circuit } = addChecks(payload, [{ ancilla: 4, start: 1, end: 5, pauli: parse("XIIII") }]);
    const r = sample(circuit, { data: [0, 1, 2, 3], ancillas: [4], noise: { p1: 0, p2: 0, pm: 0 }, shots: 200 });
    expect(r.kept).toBe(200);
    expect(r.fidelityAll).toBe(1);
  });

  it("independent validator: valid check returns X_a to itself, a wrong one does not", () => {
    const { circuit } = addChecks(payload, [{ ancilla: 4, start: 1, end: 5, pauli: parse("XIIII") }]);
    expect(checkIsDeterministic(circuit, 4)).toBe(true);
    // Hand-build a broken check: X0 at start, X0 X1 X2 at end (S turned X into Y, so this is wrong).
    const broken: Circuit = {
      n: 5,
      ops: [
        payload.ops[0],
        { kind: "CP", c: 4, t: 0, p: "X" },
        ...payload.ops.slice(1, 5),
        { kind: "CP", c: 4, t: 0, p: "X" },
        { kind: "CP", c: 4, t: 1, p: "X" },
        { kind: "CP", c: 4, t: 2, p: "X" },
        payload.ops[5],
      ],
    };
    expect(checkIsDeterministic(broken, 4)).toBe(false);
  });

  it("a Z check opening on |0...0> needs no opening gates and stays deterministic", () => {
    const { circuit, checks } = addChecks(payload, [{ ancilla: 4, start: 0, end: 6, pauli: parse("IIIZI") }]);
    expect(checks[0].openOnInput).toBe(true);
    expect(checks[0].gates).toBe(1);
    expect(checkIsDeterministic(circuit, 4, parse("IIIZI"))).toBe(true);
    const r = sample(circuit, { data: [0, 1, 2, 3], ancillas: [4], noise: { p1: 0, p2: 0, pm: 0 }, shots: 100 });
    expect(r.kept).toBe(100);
  });

  const noise = { p1: 0.001, p2: 0.01, pm: 0.01 };
  const big: Circuit = { ...payload, n: 6 };
  const plain = () => sample(big, { data: [0, 1, 2, 3], ancillas: [], noise, shots: 40000, seed: 1 });

  it("good checks raise post-selected fidelity and cost shots", () => {
    const base = plain();
    const { circuit } = addChecks(big, [
      { ancilla: 4, start: 0, end: 6, pauli: parse("IIIZII") },
      { ancilla: 5, start: 0, end: 3, pauli: parse("IZIIII") },
    ]);
    const r = sample(circuit, { data: [0, 1, 2, 3], ancillas: [4, 5], noise, shots: 40000, seed: 3 });
    expect(r.acceptance).toBeLessThan(0.97);
    expect(r.fidelityKept).toBeGreaterThan(base.fidelityAll + 0.003);
  });

  it("a badly placed check lowers fidelity: its own gates add more noise than it catches", () => {
    const base = plain();
    const { circuit } = addChecks(big, [{ ancilla: 4, start: 2, end: 3, pauli: parse("IXIIII") }]);
    const r = sample(circuit, { data: [0, 1, 2, 3], ancillas: [4], noise, shots: 40000, seed: 2 });
    expect(r.fidelityKept).toBeLessThan(base.fidelityAll);
  });

  it("T gate on the thread blocks the check", () => {
    const withT: Circuit = { n: 5, ops: [...payload.ops.slice(0, 2), { kind: "T", q: 1 }, ...payload.ops.slice(2)] };
    const r = propagate(withT, parse("XIIII"), 1, 6);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("non-clifford");
  });
});
