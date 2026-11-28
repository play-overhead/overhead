import { type Pauli, type PauliChar } from "./pauli";

export type OneQ = "H" | "S" | "Sdg" | "X" | "Y" | "Z" | "T" | "Tdg";
export type Gate =
  | { kind: OneQ; q: number }
  | { kind: "CX" | "CZ"; c: number; t: number }
  /** Controlled single-qubit Pauli, control c (a check ancilla), target t. */
  | { kind: "CP"; c: number; t: number; p: Exclude<PauliChar, "I"> };

export interface Circuit {
  /** Total number of qubits, data plus ancillas. */
  n: number;
  ops: Gate[];
}

export const qubitsOf = (g: Gate): number[] => ("q" in g ? [g.q] : [g.c, g.t]);
export const isTwoQubit = (g: Gate): boolean => !("q" in g);
export const isClifford = (g: Gate): boolean => g.kind !== "T" && g.kind !== "Tdg";

export function tCount(c: Circuit): number {
  return c.ops.filter((g) => g.kind === "T" || g.kind === "Tdg").length;
}

/** ASAP layering: each op goes in the first layer after every earlier op on its qubits. */
export function layers(c: Circuit): number[] {
  const free = new Array(c.n).fill(0);
  return c.ops.map((g) => {
    const qs = qubitsOf(g);
    const l = Math.max(...qs.map((q) => free[q]));
    qs.forEach((q) => (free[q] = l + 1));
    return l;
  });
}

export function depth(c: Circuit): number {
  const ls = layers(c);
  return ls.length ? Math.max(...ls) + 1 : 0;
}

/**
 * Signed Heisenberg conjugation P -> U P U† for one gate, in place.
 * Returns false if the result is not a Pauli (a T gate acting on an X or Y component).
 */
export function conjugate(p: Pauli, g: Gate): boolean {
  const { x, z } = p;
  switch (g.kind) {
    case "H": {
      const q = g.q;
      p.sign = (p.sign ^ (x[q] & z[q])) as 0 | 1;
      const t = x[q];
      x[q] = z[q];
      z[q] = t;
      return true;
    }
    case "S": {
      const q = g.q;
      p.sign = (p.sign ^ (x[q] & z[q])) as 0 | 1;
      z[q] ^= x[q];
      return true;
    }
    case "Sdg": {
      // S† = S S S
      for (let i = 0; i < 3; i++) conjugate(p, { kind: "S", q: g.q });
      return true;
    }
    case "X":
      p.sign = (p.sign ^ z[g.q]) as 0 | 1;
      return true;
    case "Z":
      p.sign = (p.sign ^ x[g.q]) as 0 | 1;
      return true;
    case "Y":
      p.sign = (p.sign ^ x[g.q] ^ z[g.q]) as 0 | 1;
      return true;
    case "T":
    case "Tdg":
      // T commutes with Z and I. X or Y components leave the Pauli group.
      return x[g.q] === 0;
    case "CX": {
      const { c, t } = g;
      p.sign = (p.sign ^ (x[c] & z[t] & (x[t] ^ z[c] ^ 1))) as 0 | 1;
      x[t] ^= x[c];
      z[c] ^= z[t];
      return true;
    }
    case "CZ": {
      conjugate(p, { kind: "H", q: g.t });
      conjugate(p, { kind: "CX", c: g.c, t: g.t });
      conjugate(p, { kind: "H", q: g.t });
      return true;
    }
    case "CP": {
      const P: OneQ = g.p;
      if (P === "X") return conjugate(p, { kind: "CX", c: g.c, t: g.t });
      if (P === "Z") return conjugate(p, { kind: "CZ", c: g.c, t: g.t });
      // CY = S_t CX S_t†  ->  conjugation applies S†, CX, S in reverse order of U = S CX S†
      conjugate(p, { kind: "Sdg", q: g.t });
      conjugate(p, { kind: "CX", c: g.c, t: g.t });
      conjugate(p, { kind: "S", q: g.t });
      return true;
    }
  }
}

/** Unsigned conjugation for Pauli frames. Same rules, phase discarded. */
export function conjugateFrame(p: Pauli, g: Gate): void {
  if (g.kind === "T" || g.kind === "Tdg") return; // frame sampling is only used on Clifford circuits
  conjugate(p, g);
}
