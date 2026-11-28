import type { SurfaceCode } from "./surface";

export const BOUNDARY = -1;

/**
 * Decoding graph for one error type. Nodes are the checks that detect it.
 * Each data qubit is an edge: between the two checks it touches, or between its single
 * check and the virtual boundary.
 */
export interface DecodingGraph {
  nodes: number[]; // check ids
  nodeIndex: Map<number, number>; // check id -> node index
  edges: { u: number; v: number; qubit: number }[]; // v = BOUNDARY allowed
  adj: { to: number; edge: number }[][];
}

export function decodingGraph(code: SurfaceCode, errorType: "X" | "Z"): DecodingGraph {
  const detectBy = errorType === "X" ? "Z" : "X";
  const checks = code.checks.filter((c) => c.type === detectBy);
  const nodes = checks.map((c) => c.id);
  const nodeIndex = new Map(nodes.map((id, k) => [id, k]));
  const touching: number[][] = Array.from({ length: code.nData }, () => []);
  checks.forEach((c, k) => c.qubits.forEach((q) => touching[q].push(k)));
  const edges: DecodingGraph["edges"] = [];
  const adj: DecodingGraph["adj"] = nodes.map(() => []);
  for (let q = 0; q < code.nData; q++) {
    const t = touching[q];
    if (t.length === 0 || t.length > 2) throw new Error(`qubit ${q} touches ${t.length} checks`);
    const u = t[0], v = t.length === 2 ? t[1] : BOUNDARY;
    const e = edges.length;
    edges.push({ u, v, qubit: q });
    adj[u].push({ to: v, edge: e });
    if (v !== BOUNDARY) adj[v].push({ to: u, edge: e });
  }
  return { nodes, nodeIndex, edges, adj };
}

/** BFS from one node. Returns distance to every node, to the boundary, and parent edges. */
export function bfs(g: DecodingGraph, src: number) {
  const n = g.nodes.length;
  const dist = new Array(n).fill(Infinity);
  const parentEdge = new Array(n).fill(-1);
  let boundaryDist = Infinity, boundaryEdge = -1, boundaryFrom = -1;
  dist[src] = 0;
  const queue = [src];
  for (let h = 0; h < queue.length; h++) {
    const u = queue[h];
    for (const { to, edge } of g.adj[u]) {
      if (to === BOUNDARY) {
        if (dist[u] + 1 < boundaryDist) {
          boundaryDist = dist[u] + 1;
          boundaryEdge = edge;
          boundaryFrom = u;
        }
        continue;
      }
      if (dist[to] === Infinity) {
        dist[to] = dist[u] + 1;
        parentEdge[to] = edge;
        queue.push(to);
      }
    }
  }
  return { dist, parentEdge, boundaryDist, boundaryEdge, boundaryFrom };
}
