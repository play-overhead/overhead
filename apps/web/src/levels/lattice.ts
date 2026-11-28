export interface LatticeLevel {
  id: string;
  number: string;
  title: string;
  goal: string;
  intro: string;
  d: number;
  p: number;
  rounds: number;
  pass: number; // rounds survived to pass
  seed: number;
  glossary: string[];
  debrief: { did: string; cost: string; real: string };
}

export const LATTICE_LEVELS: LatticeLevel[] = [
  {
    id: "lattice-1",
    number: "3.1",
    title: "Pair the lights",
    goal: "Survive at least 2 of 3 rounds at distance 3.",
    intro:
      "Hidden X errors have hit the data. The green Z checks that see an odd number of them light up. Pair every lit check with another one, or with the top or bottom edge. Each pair becomes a chain of corrections between them.",
    d: 3,
    p: 0.07,
    rounds: 3,
    pass: 2,
    seed: 31,
    glossary: ["syndrome", "decoder", "surface-code"],
    debrief: {
      did: "You decoded syndromes by hand: matching defects so the correction cancels the error up to a stabilizer.",
      cost: "17 physical qubits for one logical qubit, plus a round of checks every cycle.",
      real: "Real decoders do this thousands of times per second. Google and IBM run matching decoders like the ones you just raced.",
    },
  },
  {
    id: "lattice-2",
    number: "3.2",
    title: "Five rounds at distance 5",
    goal: "Survive at least 3 of 5 rounds. Match the best decoder for gold.",
    intro:
      "Bigger code, more lights. The shortest pairing is usually right, but not always: watch the edges. Pairing a check with the wrong edge can complete a logical operator.",
    d: 5,
    p: 0.06,
    rounds: 5,
    pass: 3,
    seed: 57,
    glossary: ["decoder", "threshold", "stabilizer"],
    debrief: {
      did: "You matched like minimum weight perfect matching: fewest flips that explain every lit check.",
      cost: "49 physical qubits. Distance 5 survives any 2 errors, so a logical error needs 3 or more in the wrong places.",
      real: "Union-Find trades a little accuracy for near linear speed. Hardware teams pick decoders by both accuracy and latency.",
    },
  },
];
