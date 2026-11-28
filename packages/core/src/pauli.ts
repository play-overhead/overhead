/**
 * Hermitian Pauli strings in the Aaronson-Gottesman convention:
 *   P = (-1)^sign * prod_q  X^x[q] Z^z[q]  with (x,z) = (1,1) read as Y.
 * Conjugation rules (U P U†) follow Aaronson and Gottesman, PRA 70, 052328 (2004).
 */
export type PauliChar = "I" | "X" | "Y" | "Z";

export interface Pauli {
  x: Uint8Array;
  z: Uint8Array;
  sign: 0 | 1;
}

export function identity(n: number): Pauli {
  return { x: new Uint8Array(n), z: new Uint8Array(n), sign: 0 };
}

export function clone(p: Pauli): Pauli {
  return { x: p.x.slice(), z: p.z.slice(), sign: p.sign };
}

/** Parse "XIZY" or "-XIZ". Character k acts on qubit k. */
export function parse(s: string): Pauli {
  let sign: 0 | 1 = 0;
  if (s.startsWith("-")) {
    sign = 1;
    s = s.slice(1);
  } else if (s.startsWith("+")) s = s.slice(1);
  const p = identity(s.length);
  p.sign = sign;
  for (let q = 0; q < s.length; q++) set(p, q, s[q] as PauliChar);
  return p;
}

export function single(n: number, q: number, c: PauliChar): Pauli {
  const p = identity(n);
  set(p, q, c);
  return p;
}

export function set(p: Pauli, q: number, c: PauliChar): void {
  p.x[q] = c === "X" || c === "Y" ? 1 : 0;
  p.z[q] = c === "Z" || c === "Y" ? 1 : 0;
}

export function at(p: Pauli, q: number): PauliChar {
  const x = p.x[q], z = p.z[q];
  return x ? (z ? "Y" : "X") : z ? "Z" : "I";
}

export function toString(p: Pauli, withSign = true): string {
  let s = "";
  for (let q = 0; q < p.x.length; q++) s += at(p, q);
  return withSign ? (p.sign ? "-" : "+") + s : s;
}

export function weight(p: Pauli): number {
  let w = 0;
  for (let q = 0; q < p.x.length; q++) if (p.x[q] | p.z[q]) w++;
  return w;
}

export function support(p: Pauli): number[] {
  const out: number[] = [];
  for (let q = 0; q < p.x.length; q++) if (p.x[q] | p.z[q]) out.push(q);
  return out;
}

export function isIdentity(p: Pauli): boolean {
  return weight(p) === 0;
}

/** True when the two strings commute (symplectic inner product is 0). */
export function commutes(a: Pauli, b: Pauli): boolean {
  let s = 0;
  for (let q = 0; q < a.x.length; q++) s ^= (a.x[q] & b.z[q]) ^ (a.z[q] & b.x[q]);
  return s === 0;
}

/** Equality up to sign. */
export function sameUpToSign(a: Pauli, b: Pauli): boolean {
  if (a.x.length !== b.x.length) return false;
  for (let q = 0; q < a.x.length; q++) if (a.x[q] !== b.x[q] || a.z[q] !== b.z[q]) return false;
  return true;
}

/** In-place product of supports, ignoring phase. Used for Pauli frames. */
export function mulFrame(into: Pauli, b: Pauli): void {
  for (let q = 0; q < into.x.length; q++) {
    into.x[q] ^= b.x[q];
    into.z[q] ^= b.z[q];
  }
}
