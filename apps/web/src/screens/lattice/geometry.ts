import { type DecodingGraph, type SurfaceCode, BOUNDARY, bfs } from "@overhead/core";

export const CELL = 76;
export const ORIGIN = 64;

export const dataXY = (code: SurfaceCode, q: number) => ({ x: ORIGIN + (q % code.d) * CELL, y: ORIGIN + Math.floor(q / code.d) * CELL });

/** Centre of a check marker: the plaquette centre, or inside the half disc for boundary checks. */
export function checkXY(code: SurfaceCode, id: number) {
  const c = code.checks[id];
  const cx = ORIGIN + (c.i + 0.5) * CELL, cy = ORIGIN + (c.j + 0.5) * CELL;
  if (c.qubits.length === 4) return { x: cx, y: cy };
  const d = code.d;
  if (c.j === -1) return { x: cx, y: ORIGIN - CELL * 0.22 };
  if (c.j === d - 1) return { x: cx, y: ORIGIN + (d - 1) * CELL + CELL * 0.22 };
  if (c.i === -1) return { x: ORIGIN - CELL * 0.22, y: cy };
  return { x: ORIGIN + (d - 1) * CELL + CELL * 0.22, y: cy };
}

export function halfDiscPath(code: SurfaceCode, id: number) {
  const c = code.checks[id], d = code.d, r = CELL / 2;
  const X = (i: number) => ORIGIN + i * CELL, Y = (j: number) => ORIGIN + j * CELL;
  if (c.j === -1) return `M${X(c.i)} ${Y(0)} A ${r} ${r} 0 0 1 ${X(c.i + 1)} ${Y(0)} Z`;
  if (c.j === d - 1) return `M${X(c.i)} ${Y(d - 1)} A ${r} ${r} 0 0 0 ${X(c.i + 1)} ${Y(d - 1)} Z`;
  if (c.i === -1) return `M${X(0)} ${Y(c.j)} A ${r} ${r} 0 0 0 ${X(0)} ${Y(c.j + 1)} Z`;
  return `M${X(d - 1)} ${Y(c.j)} A ${r} ${r} 0 0 1 ${X(d - 1)} ${Y(c.j + 1)} Z`;
}

/** Data qubits on the shortest path from one check to another, or to the top or bottom edge. */
export function pathQubits(code: SurfaceCode, g: DecodingGraph, from: number, to: number | "top" | "bottom"): number[] {
  const src = g.nodeIndex.get(from)!;
  const tree = bfs(g, src);
  const walk = (node: number): number[] => {
    const out: number[] = [];
    let cur = node;
    while (tree.parentEdge[cur] !== -1) {
      const e = g.edges[tree.parentEdge[cur]];
      out.push(e.qubit);
      cur = e.u === cur ? e.v : e.u;
    }
    return out;
  };
  if (typeof to === "number") return walk(g.nodeIndex.get(to)!);
  const row = to === "top" ? 0 : code.d - 1;
  let best = Infinity, bestQ = -1, bestNode = -1;
  g.edges.forEach((e) => {
    if (e.v !== BOUNDARY || Math.floor(e.qubit / code.d) !== row) return;
    const dist = tree.dist[e.u] + 1;
    if (dist < best) {
      best = dist;
      bestQ = e.qubit;
      bestNode = e.u;
    }
  });
  return bestQ < 0 ? [] : [bestQ, ...walk(bestNode)];
}
