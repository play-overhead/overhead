import { type DecodingGraph, BOUNDARY, bfs } from "./graph";

/**
 * Minimum weight perfect matching decoder, solved exactly.
 * Each defect is matched to another defect or to the boundary, minimising total path length.
 * We solve this by dynamic programming over subsets of defects, which is exact and fast for
 * up to MAX_EXACT defects (the sizes used in the game). Weights are shortest path lengths in
 * the decoding graph, as in PyMatching with unit weights.
 */
export const MAX_EXACT = 22;

export interface Decoding {
  /** Data qubits to flip. */
  correction: Uint8Array;
  /** Total weight of the chosen matching. */
  weight: number;
  /** Pairs of defect node indices; partner -1 means the boundary. */
  pairs: [number, number][];
  /** Data qubits on each pair's path, for drawing. */
  paths: number[][];
}

function pathQubits(g: DecodingGraph, tree: ReturnType<typeof bfs>, target: number): number[] {
  const out: number[] = [];
  let cur = target;
  while (tree.parentEdge[cur] !== -1) {
    const e = g.edges[tree.parentEdge[cur]];
    out.push(e.qubit);
    cur = e.u === cur ? e.v : e.u;
  }
  return out;
}

function boundaryPath(g: DecodingGraph, tree: ReturnType<typeof bfs>): number[] {
  return [g.edges[tree.boundaryEdge].qubit, ...pathQubits(g, tree, tree.boundaryFrom)];
}

export function decodeMWPM(g: DecodingGraph, defectChecks: number[], nData: number): Decoding {
  const defects = defectChecks.map((id) => {
    const k = g.nodeIndex.get(id);
    if (k === undefined) throw new Error(`check ${id} is not in this decoding graph`);
    return k;
  });
  const m = defects.length;
  if (m > MAX_EXACT) throw new Error(`too many defects for the exact solver (${m})`);
  const trees = defects.map((k) => bfs(g, k));
  const pd = (a: number, b: number) => trees[a].dist[defects[b]];
  const bd = (a: number) => trees[a].boundaryDist;

  const full = (1 << m) - 1;
  const cost = new Float64Array(1 << m).fill(Infinity);
  const choice = new Int32Array(1 << m).fill(-2);
  cost[0] = 0;
  for (let mask = 1; mask <= full; mask++) {
    let i = 0;
    while (!(mask & (1 << i))) i++;
    const rest = mask & ~(1 << i);
    let best = bd(i) + cost[rest], pick = -1;
    for (let j = i + 1; j < m; j++) {
      if (!(rest & (1 << j))) continue;
      const c = pd(i, j) + cost[rest & ~(1 << j)];
      if (c < best) {
        best = c;
        pick = j;
      }
    }
    cost[mask] = best;
    choice[mask] = pick;
  }

  const correction = new Uint8Array(nData);
  const pairs: [number, number][] = [];
  const paths: number[][] = [];
  let mask = full;
  while (mask) {
    let i = 0;
    while (!(mask & (1 << i))) i++;
    const j = choice[mask];
    let qs: number[];
    if (j === -1) {
      qs = boundaryPath(g, trees[i]);
      pairs.push([i, -1]);
      mask &= ~(1 << i);
    } else {
      qs = pathQubits(g, trees[i], defects[j]);
      pairs.push([i, j]);
      mask &= ~((1 << i) | (1 << j));
    }
    paths.push(qs);
    for (const q of qs) correction[q] ^= 1;
  }
  return { correction, weight: cost[full], pairs, paths };
}


