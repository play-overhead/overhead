export type ModeId = "learn" | "loom" | "bench" | "lattice" | "finale";

export interface Mode {
  id: ModeId;
  index: string;
  track: string;
  title: string;
  blurb: string;
  route: string;
  levels: number;
  locked?: boolean;
}

export const MODES: Mode[] = [
  { id: "learn", index: "00", track: "Learn", title: "Four primers", blurb: "Paulis, parity, averages and stabilizers. Two minutes each.", route: "/learn", levels: 4 },
  { id: "loom", index: "01", track: "Detection", title: "The Check Loom", blurb: "Thread Pauli checks through a circuit. Catch errors, discard bad shots.", route: "/play/loom", levels: 4 },
  { id: "bench", index: "02", track: "Mitigation", title: "The Bias Bench", blurb: "Pull a noisy average back to the truth. Mind the shot bill.", route: "/play/bench", levels: 4 },
  { id: "lattice", index: "03", track: "Correction", title: "The Lattice", blurb: "Be the decoder on a surface code. Then watch the threshold appear.", route: "/play/lattice", levels: 2 },
  { id: "finale", index: "04", track: "Finale", title: "Game of Surface Codes", blurb: "Schedule logical operations with lattice surgery. All three currencies at once. In development.", route: "/play/finale", levels: 1, locked: true },
];

export const WORTH_KNOWING = [
  "Mitigation fixes averages, not answers. The mean can be right while every single shot is still wrong.",
  "Detection never fixes an error. It only tells you which runs to throw away.",
  "Above threshold, adding qubits to a surface code makes it worse. Below it, every step in distance buys an exponential gain.",
  "A T gate is cheap on paper and expensive in a fault tolerant machine. It needs a magic state.",
];

export const SPECTRUM = ["Suppression", "Mitigation", "Detection", "Correction", "Fault tolerance"] as const;
