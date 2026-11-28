import { type DecodingGraph, BOUNDARY } from "./graph";

/**
 * Union-Find decoder (Delfosse and Nickerson, Quantum 5, 595 (2021)).
 * 1. Grow: every cluster with an odd number of defects and no boundary contact grows by
 *    half an edge in every direction. Fully grown edges merge clusters.
 * 2. Peel: take a spanning forest of the grown region (rooted at the boundary when it is
 *    reached) and walk it from the leaves, flipping each edge whose child holds a defect.
 * Near linear time, slightly lower threshold than MWPM.
 */
export interface UFDecoding {
  correction: Uint8Array;
  weight: number;
  /** Final growth of each edge: 0, 1 (half) or 2 (full). */
  support: Uint8Array;
  rounds: number;
}

export function decodeUnionFind(g: DecodingGraph, defectChecks: number[], nData: number): UFDecoding {
  const n = g.nodes.length;
  const B = n; // virtual boundary node
  const ends = (e: number): [number, number] => {
    const { u, v } = g.edges[e];
    return [u, v === BOUNDARY ? B : v];
  };

  const parent = Array.from({ length: n + 1 }, (_, i) => i);
  const parity = new Uint8Array(n + 1);
  const touches = new Uint8Array(n + 1);
  touches[B] = 1;
  const defect = new Uint8Array(n + 1);
  for (const id of defectChecks) {
    const k = g.nodeIndex.get(id);
    if (k === undefined) throw new Error(`check ${id} is not in this decoding graph`);
    defect[k] ^= 1;
    parity[k] ^= 1;
  }

  const find = (a: number): number => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  };
  const union = (a: number, b: number) => {
    let ra = find(a), rb = find(b);
    if (ra === rb) return;
    if (ra === B) [ra, rb] = [rb, ra]; // keep boundary as root
    parent[ra] = rb;
    parity[rb] ^= parity[ra];
    touches[rb] |= touches[ra];
  };
  const isOdd = (r: number) => parity[r] === 1 && touches[r] === 0;

  const support = new Uint8Array(g.edges.length);
  let rounds = 0;
  for (;;) {
    let anyOdd = false;
    for (let k = 0; k < n; k++) if (find(k) === k && isOdd(k)) { anyOdd = true; break; }
    if (!anyOdd) break;
    rounds++;
    const grow = new Uint8Array(g.edges.length);
    for (let e = 0; e < g.edges.length; e++) {
      if (support[e] === 2) continue;
      const [u, v] = ends(e);
      const ru = find(u), rv = find(v);
      grow[e] = (isOdd(ru) ? 1 : 0) + (isOdd(rv) ? 1 : 0);
    }
    const full: number[] = [];
    for (let e = 0; e < g.edges.length; e++) {
      if (!grow[e]) continue;
      support[e] = Math.min(2, support[e] + grow[e]);
      if (support[e] === 2) full.push(e);
    }
    for (const e of full) {
      const [u, v] = ends(e);
      union(u, v);
    }
    if (rounds > 4 * (n + 1)) throw new Error("Union-Find did not converge");
  }

  // Peeling over the erasure (fully grown edges).
  const adj: { to: number; edge: number }[][] = Array.from({ length: n + 1 }, () => []);
  for (let e = 0; e < g.edges.length; e++) {
    if (support[e] !== 2) continue;
    const [u, v] = ends(e);
    adj[u].push({ to: v, edge: e });
    adj[v].push({ to: u, edge: e });
  }
  const seen = new Uint8Array(n + 1);
  const parentEdge = new Int32Array(n + 1).fill(-1);
  const parentNode = new Int32Array(n + 1).fill(-1);
  const order: number[] = [];
  const visit = (root: number) => {
    seen[root] = 1;
    const q = [root];
    for (let h = 0; h < q.length; h++) {
      const u = q[h];
      order.push(u);
      for (const { to, edge } of adj[u]) {
        if (seen[to]) continue;
        seen[to] = 1;
        parentEdge[to] = edge;
        parentNode[to] = u;
        q.push(to);
      }
    }
  };
  visit(B);
  for (let k = 0; k < n; k++) if (!seen[k]) visit(k);

  const correction = new Uint8Array(nData);
  let weight = 0;
  for (let i = order.length - 1; i >= 0; i--) {
    const v = order[i];
    if (parentEdge[v] === -1 || !defect[v]) continue;
    correction[g.edges[parentEdge[v]].qubit] ^= 1;
    weight++;
    defect[v] = 0;
    defect[parentNode[v]] ^= 1;
  }
  return { correction, weight, support, rounds };
}
