/**
 * Turns the exact Bench data (python/overhead_sim/bench.py) into estimates with honest error bars.
 * Means come straight from exact density matrix simulation. Shot noise is the only thing modelled
 * here, using the exact per-shot variance of each estimator.
 */
import bench from "../data/bench.json";
import type { Gate, Readout } from "../levels/bench";

export const IDEAL = bench.ideal;
export const RF = bench.readoutFactor; // (1 - 2 pr) on the measured qubit
export const ZNE_FACTORS = [1, 1.5, 2, 2.5, 3, 4, 5];
export type Fit = "linear" | "exponential";

export interface Config {
  gate: Gate;
  readout: Readout;
  twirl: boolean;
  zneFactors: number[];
  fit: Fit;
  slcIndex: number; // index into pec rows (0 = full PEC)
  pnaIndex: number;
}

export interface Estimate {
  mean: number; // expected value of the estimator (exact)
  sigma: number; // one standard deviation for the shot budget
  shotsUsed: number;
  overhead: number; // shot multiplier vs a plain run for the same error bar
  note: string;
  zne?: { c: number; y: number; s: number }[];
  zneCurve?: (c: number) => number;
  classicalTerms?: number;
}

type TwirlData = (typeof bench.twirl)["on"];
const data = (twirl: boolean): TwirlData => (twirl ? bench.twirl.on : bench.twirl.off);

/** OLS intercept weights for y = a + b c, evaluated at c = 0. */
function interceptWeights(cs: number[]): number[] {
  const n = cs.length;
  const mc = cs.reduce((a, b) => a + b, 0) / n;
  const sxx = cs.reduce((a, c) => a + (c - mc) ** 2, 0);
  return cs.map((c) => 1 / n - (mc * (c - mc)) / sxx);
}

export function estimate(cfg: Config, shots: number): Estimate {
  const d = data(cfg.twirl);
  const fix = cfg.readout !== "none";
  const n = fix ? Math.round(shots * 0.9) : shots; // 10% of shots go to readout calibration
  const scale = fix ? 1 / RF : 1; // dividing by the calibrated factor also scales the scatter
  const meas = (v: number) => (fix ? v : RF * v); // expected measured value of a Z type observable

  if (cfg.gate === "zne") {
    const cs = [...cfg.zneFactors].sort((a, b) => a - b);
    if (cs.length < 2) return { mean: meas(d.zne["1"]), sigma: Math.sqrt((1 - (RF * d.zne["1"]) ** 2) / n) * scale, shotsUsed: shots, overhead: 1, note: "Pick at least two noise factors." };
    const per = n / cs.length;
    const pts = cs.map((c) => {
      const y = meas(d.zne[String(c) as keyof typeof d.zne]);
      const raw = RF * d.zne[String(c) as keyof typeof d.zne];
      return { c, y, s: Math.sqrt((1 - raw * raw) / per) * scale };
    });
    const w = interceptWeights(cs);
    let mean: number, sigma: number, curve: (c: number) => number;
    if (cfg.fit === "linear") {
      mean = w.reduce((a, wi, i) => a + wi * pts[i].y, 0);
      sigma = Math.sqrt(w.reduce((a, wi, i) => a + wi * wi * pts[i].s ** 2, 0));
      const mc = cs.reduce((a, b) => a + b, 0) / cs.length;
      const my = pts.reduce((a, p) => a + p.y, 0) / pts.length;
      const b = pts.reduce((a, p) => a + (p.c - mc) * (p.y - my), 0) / cs.reduce((a, c) => a + (c - mc) ** 2, 0);
      curve = (c) => my + b * (c - mc);
    } else {
      const ly = pts.map((p) => Math.log(p.y));
      const a = w.reduce((acc, wi, i) => acc + wi * ly[i], 0);
      mean = Math.exp(a);
      sigma = mean * Math.sqrt(w.reduce((acc, wi, i) => acc + wi * wi * (pts[i].s / pts[i].y) ** 2, 0));
      const mc = cs.reduce((x, y) => x + y, 0) / cs.length;
      const ml = ly.reduce((x, y) => x + y, 0) / ly.length;
      const b = cs.reduce((acc, c, i) => acc + (c - mc) * (ly[i] - ml), 0) / cs.reduce((acc, c) => acc + (c - mc) ** 2, 0);
      curve = (c) => Math.exp(ml + b * (c - mc));
    }
    const plain = Math.sqrt((1 - IDEAL * IDEAL) / shots);
    return { mean, sigma, shotsUsed: shots, overhead: (sigma / plain) ** 2, note: cfg.fit === "linear" ? "A straight line through a decaying curve undershoots." : "Noise compounds layer by layer, so the decay is close to exponential.", zne: pts, zneCurve: curve };
  }

  if (cfg.gate === "pec") {
    const row = d.pec[Math.min(cfg.slcIndex, d.pec.length - 1)];
    const sigma = Math.sqrt(row.gamma2 / n) * scale;
    return { mean: meas(row.mean), sigma, shotsUsed: shots, overhead: row.gamma2, note: row.tol === 0 ? "Full PEC: unbiased for the learned noise." : `Lightcone trimmed: bias bound ${row.biasBound.toFixed(3)}.` };
  }

  if (cfg.gate === "pna") {
    const row = d.pna[Math.min(cfg.pnaIndex, d.pna.length - 1)];
    const sigma = (row.norm1 / Math.sqrt(n)) * scale;
    return { mean: meas(row.mean), sigma, shotsUsed: shots, overhead: row.norm1 ** 2, note: `${row.terms} Pauli terms in the new observable.`, classicalTerms: row.terms };
  }

  const raw = RF * d.noisy;
  return { mean: meas(d.noisy), sigma: Math.sqrt((1 - raw * raw) / n) * scale, shotsUsed: shots, overhead: 1, note: "No gate noise mitigation." };
}

export function gaussian(rng: () => number): number {
  const u = Math.max(rng(), 1e-12), v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export const PEC_ROWS = (twirl: boolean) => data(twirl).pec;
export const PNA_ROWS = (twirl: boolean) => data(twirl).pna;
export const META = bench.meta;
export const NOISY_ON = bench.twirl.on.noisy;
export const NOISY_OFF = bench.twirl.off.noisy;
