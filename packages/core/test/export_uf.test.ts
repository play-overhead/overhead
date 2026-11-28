/** OVERHEAD_EXPORT=1 writes the Union-Find code capacity curve for the threshold lab. */
import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { decodeUnionFind, decodingGraph, isLogicalFailure, makeRng, sampleErrors, surfaceCode, syndrome } from "../src";

it.runIf(process.env.OVERHEAD_EXPORT === "1")("export UF threshold", () => {
  const ps = [0.02, 0.04, 0.06, 0.08, 0.09, 0.1, 0.11, 0.12, 0.14, 0.16];
  const shots = 20000;
  const out: Record<string, { p: number; pl: number; err: number; shots: number }[]> = {};
  for (const d of [3, 5, 7]) {
    const code = surfaceCode(d), g = decodingGraph(code, "X");
    out[String(d)] = ps.map((p) => {
      const rng = makeRng(d * 1000 + Math.round(p * 1000));
      let fails = 0;
      for (let s = 0; s < shots; s++) {
        const e = sampleErrors(code, p, rng);
        const c = decodeUnionFind(g, syndrome(code, e, "X"), code.nData).correction;
        if (isLogicalFailure(code, e.map((v, q) => v ^ c[q]), "X")) fails++;
      }
      const pl = fails / shots;
      return { p, pl, err: Math.sqrt(Math.max(pl * (1 - pl), 1e-12) / shots), shots };
    });
  }
  writeFileSync("apps/web/src/data/threshold_uf.json", JSON.stringify({ decoder: "Union-Find (packages/core)", codeCapacity: out }, null, 1));
  for (const d of ["3", "5", "7"]) console.log("UF d" + d, out[d].map((r) => `${r.p}:${r.pl.toFixed(4)}`).join(" "));
}, 600000);
