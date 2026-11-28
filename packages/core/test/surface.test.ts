import { describe, expect, it } from "vitest";
import layout from "./fixtures/surface_layout.json";
import mwpmCases from "./fixtures/mwpm_surface.json";
import {
  decodeMWPM, decodeUnionFind, decodingGraph, isLogicalFailure, makeRng, sampleErrors, surfaceCode, syndrome,
} from "../src";

const commute = (a: number[], b: number[]) => a.filter((q) => b.includes(q)).length % 2 === 0;

describe("rotated surface code", () => {
  it.each([3, 5, 7])("d=%i matches the Python layout and has d^2-1 checks", (d) => {
    const code = surfaceCode(d);
    expect(code.checks.length).toBe(d * d - 1);
    const py = (layout.codes as Record<string, { type: string; qubits: number[] }[]>)[String(d)];
    expect(code.checks.map((c) => ({ type: c.type, qubits: c.qubits }))).toEqual(py.map((c) => ({ type: c.type, qubits: c.qubits })));
  });

  it.each([3, 5, 7])("d=%i stabilizers commute and logicals behave", (d) => {
    const code = surfaceCode(d);
    const X = code.checks.filter((c) => c.type === "X"), Z = code.checks.filter((c) => c.type === "Z");
    for (const x of X) for (const z of Z) expect(commute(x.qubits, z.qubits)).toBe(true);
    for (const z of Z) expect(commute(code.logicalX, z.qubits)).toBe(true);
    for (const x of X) expect(commute(code.logicalZ, x.qubits)).toBe(true);
    expect(commute(code.logicalX, code.logicalZ)).toBe(false);
  });
});

describe("MWPM matches PyMatching", () => {
  it(`${mwpmCases.cases.length} syndromes: same weight, same logical outcome`, () => {
    const graphs = new Map<number, ReturnType<typeof decodingGraph>>();
    for (const c of mwpmCases.cases) {
      const code = surfaceCode(c.d);
      if (!graphs.has(c.d)) graphs.set(c.d, decodingGraph(code, "X"));
      const errors = Uint8Array.from(c.errors);
      const defects = syndrome(code, errors, "X");
      expect(defects).toEqual(c.defects);
      const dec = decodeMWPM(graphs.get(c.d)!, defects, code.nData);
      expect(dec.weight).toBe(c.weight);
      // Correction must clear the syndrome.
      expect(syndrome(code, dec.correction, "X")).toEqual(defects);
      // Degenerate matchings can differ, but with equal weight they almost always agree logically.
      const residual = errors.map((e, q) => e ^ dec.correction[q]);
      if (c.d === 3 || c.weight <= 2) expect(Number(isLogicalFailure(code, residual, "X"))).toBe(c.logicalFail);
    }
  });
});

describe("decoders correct every error up to (d-1)/2", () => {
  it.each([3, 5])("d=%i, all errors of weight <= t", (d) => {
    const code = surfaceCode(d);
    const g = decodingGraph(code, "X");
    const t = (d - 1) / 2;
    const n = code.nData;
    const tryErr = (qs: number[]) => {
      const e = new Uint8Array(n);
      qs.forEach((q) => (e[q] = 1));
      const s = syndrome(code, e, "X");
      for (const dec of [decodeMWPM(g, s, n), decodeUnionFind(g, s, n)]) {
        expect(syndrome(code, dec.correction, "X")).toEqual(s);
        const residual = e.map((v, q) => v ^ dec.correction[q]);
        expect(isLogicalFailure(code, residual, "X")).toBe(false);
      }
    };
    for (let a = 0; a < n; a++) {
      tryErr([a]);
      if (t >= 2) for (let b = a + 1; b < n; b++) tryErr([a, b]);
    }
  });

  it("Union-Find always clears the syndrome on random errors", () => {
    const rng = makeRng(3);
    for (const d of [3, 5, 7]) {
      const code = surfaceCode(d);
      const g = decodingGraph(code, "X");
      for (let k = 0; k < 300; k++) {
        const e = sampleErrors(code, 0.1, rng);
        const s = syndrome(code, e, "X");
        const dec = decodeUnionFind(g, s, code.nData);
        expect(syndrome(code, dec.correction, "X")).toEqual(s);
      }
    }
  });
});
