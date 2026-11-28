/**
 * Rotated surface code of odd distance d.
 * Data qubit (i, j) has index j * d + i, with i the column and j the row (row 0 at the top).
 * Plaquette (i, j) has corners (i, j), (i+1, j), (i, j+1), (i+1, j+1), for i, j in [-1, d-1].
 * Checkerboard: type X when (i + j) is even, Z when odd.
 * Bulk plaquettes are all kept. Weight two boundary plaquettes are kept on the top and
 * bottom edges when they are X type, and on the left and right edges when they are Z type.
 * That gives (d-1)^2 + 2(d-1) = d^2 - 1 checks.
 * Logical X is a column of X (top to bottom), logical Z is a row of Z (left to right).
 */
export type CheckType = "X" | "Z";

export interface Check {
  id: number;
  type: CheckType;
  /** Plaquette coordinates (top left corner index). */
  i: number;
  j: number;
  qubits: number[];
}

export interface SurfaceCode {
  d: number;
  nData: number;
  checks: Check[];
  logicalX: number[]; // support of logical X (column 0)
  logicalZ: number[]; // support of logical Z (row 0)
}

export function surfaceCode(d: number): SurfaceCode {
  if (d < 3 || d % 2 === 0) throw new Error("distance must be odd and at least 3");
  const idx = (i: number, j: number) => j * d + i;
  const inside = (i: number, j: number) => i >= 0 && i < d && j >= 0 && j < d;
  const checks: Check[] = [];
  for (let j = -1; j < d; j++) {
    for (let i = -1; i < d; i++) {
      const type: CheckType = (((i + j) % 2) + 2) % 2 === 0 ? "X" : "Z";
      const corners: [number, number][] = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]];
      const qs = corners.filter(([a, b]) => inside(a, b)).map(([a, b]) => idx(a, b));
      if (qs.length === 4) checks.push({ id: checks.length, type, i, j, qubits: qs });
      else if (qs.length === 2) {
        const topBottom = j === -1 || j === d - 1;
        const leftRight = i === -1 || i === d - 1;
        if ((topBottom && type === "X") || (leftRight && type === "Z")) checks.push({ id: checks.length, type, i, j, qubits: qs });
      }
    }
  }
  const logicalX = Array.from({ length: d }, (_, j) => idx(0, j));
  const logicalZ = Array.from({ length: d }, (_, i) => idx(i, 0));
  return { d, nData: d * d, checks, logicalX, logicalZ };
}

/** Syndrome of an error of the given Pauli type: which checks of the opposite type fire. */
export function syndrome(code: SurfaceCode, errors: Uint8Array, errorType: "X" | "Z"): number[] {
  const detectBy: CheckType = errorType === "X" ? "Z" : "X";
  const out: number[] = [];
  for (const c of code.checks) {
    if (c.type !== detectBy) continue;
    let par = 0;
    for (const q of c.qubits) par ^= errors[q];
    if (par) out.push(c.id);
  }
  return out;
}

/**
 * After correction, is the residual a logical operator?
 * For X errors the residual (which has empty syndrome) is a logical X exactly when it
 * anticommutes with logical Z, that is when its overlap with row 0 is odd.
 */
export function isLogicalFailure(code: SurfaceCode, residual: Uint8Array, errorType: "X" | "Z"): boolean {
  const probe = errorType === "X" ? code.logicalZ : code.logicalX;
  let par = 0;
  for (const q of probe) par ^= residual[q];
  return par === 1;
}

/** Independent errors of one type on each data qubit with probability p (code capacity). */
export function sampleErrors(code: SurfaceCode, p: number, rng: () => number): Uint8Array {
  const e = new Uint8Array(code.nData);
  for (let q = 0; q < code.nData; q++) e[q] = rng() < p ? 1 : 0;
  return e;
}
