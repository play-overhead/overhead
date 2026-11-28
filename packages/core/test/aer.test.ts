import { describe, expect, it } from "vitest";
import circuits from "./fixtures/loom_circuits.json";
import aer from "./fixtures/aer_loom.json";
import { type Gate, sample } from "../src";

describe("frame sampler agrees with Qiskit Aer density-matrix simulation", () => {
  for (const c of circuits.cases.filter((c) => !c.payload.some((g) => g.kind === "T"))) {
    it(c.name, () => {
      const exact = aer.cases.find((a) => a.name === c.name)!;
      const r = sample({ n: c.n, ops: c.ops as Gate[] }, { data: c.data, ancillas: c.ancillas, noise: circuits.noise, shots: 200000, seed: 4242 });
      // 200k shots: one sigma is about 0.0006 on these fidelities. Allow five sigma.
      expect(Math.abs(r.fidelityAll - exact.fidelityAll)).toBeLessThan(0.003);
      expect(Math.abs(r.fidelityKept - exact.fidelityKept)).toBeLessThan(0.003);
      expect(Math.abs(r.acceptance - exact.acceptance)).toBeLessThan(0.003);
    });
  }
});
