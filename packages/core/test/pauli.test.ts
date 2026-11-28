import { describe, expect, it } from "vitest";
import fixtures from "./fixtures/pauli_propagation.json";
import { type Circuit, type Gate, conjugate, parse, toString, commutes } from "../src";

describe("Pauli conjugation matches Qiskit (U P U†)", () => {
  it(`all ${fixtures.cases.length} random Clifford cases`, () => {
    for (const c of fixtures.cases) {
      const p = parse(c.pauli);
      for (const g of c.ops as Gate[]) expect(conjugate(p, g)).toBe(true);
      expect(toString(p)).toBe(c.expected);
    }
  });
});

describe("textbook identities", () => {
  const cases: [string, Gate, string][] = [
    ["+X", { kind: "H", q: 0 }, "+Z"],
    ["+Y", { kind: "H", q: 0 }, "-Y"],
    ["+X", { kind: "S", q: 0 }, "+Y"],
    ["+Y", { kind: "S", q: 0 }, "-X"],
    ["+X", { kind: "Sdg", q: 0 }, "-Y"],
    ["+XI", { kind: "CX", c: 0, t: 1 }, "+XX"],
    ["+IZ", { kind: "CX", c: 0, t: 1 }, "+ZZ"],
    ["+YI", { kind: "CX", c: 0, t: 1 }, "+YX"],
    ["+XI", { kind: "CZ", c: 0, t: 1 }, "+XZ"],
    ["+IX", { kind: "CP", c: 0, t: 1, p: "Y" }, "+ZX"],
    ["+XI", { kind: "CP", c: 0, t: 1, p: "Y" }, "+XY"],
  ];
  it.each(cases)("%s through %o", (inp, g, out) => {
    const p = parse(inp);
    conjugate(p, g);
    expect(toString(p)).toBe(out);
  });

  it("T keeps Z, rejects X", () => {
    expect(conjugate(parse("Z"), { kind: "T", q: 0 })).toBe(true);
    expect(conjugate(parse("X"), { kind: "T", q: 0 })).toBe(false);
  });

  it("commutation", () => {
    expect(commutes(parse("XX"), parse("ZZ"))).toBe(true);
    expect(commutes(parse("XI"), parse("ZI"))).toBe(false);
  });
});

export const demo: Circuit = { n: 1, ops: [] };
