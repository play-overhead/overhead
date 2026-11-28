export type Gate = "none" | "zne" | "pec" | "pna";
export type Readout = "none" | "trex" | "m3";

export interface BenchLevel {
  id: string;
  number: string;
  title: string;
  goal: string;
  intro: string;
  shots: number;
  margin: number;
  gates: Gate[]; // gate-noise methods on offer
  readouts: Readout[];
  twirlChoice: boolean; // can the player switch twirling off?
  twirlDefault: boolean;
  dd: boolean;
  glossary: string[];
  debrief: { did: string; cost: string; real: string };
}

export const BENCH_LEVELS: BenchLevel[] = [
  {
    id: "bench-1",
    number: "2.1",
    title: "Extrapolate to zero noise",
    goal: "Get within ±0.03 of the ideal value, bias and error bar included, with 80,000 shots.",
    intro: "Amplify the learned noise on purpose, measure at a few noise levels, and extrapolate back to zero. Two choices matter: which noise factors, and which curve you fit. Readout errors are not amplified, so they need their own fix.",
    shots: 80000,
    margin: 0.03,
    gates: ["none", "zne"],
    readouts: ["none", "trex"],
    twirlChoice: false,
    twirlDefault: true,
    dd: false,
    glossary: ["zne", "trex", "expectation"],
    debrief: {
      did: "You recovered the zero noise value by fitting how the answer decays as noise grows.",
      cost: "Shots split across noise levels, and extrapolation amplifies their scatter. The fit model is a hidden bias.",
      real: "Qiskit's Estimator offers ZNE with probabilistic error amplification, using noise learned on the device.",
    },
  },
  {
    id: "bench-2",
    number: "2.2",
    title: "Cancel, then trim",
    goal: "Get within ±0.02 of the ideal value with 90,000 shots.",
    intro: "Probabilistic error cancellation removes the learned noise exactly, on average. The price is a sampling overhead γ² that grows exponentially with the noise. A shaded lightcone shows which errors barely touch your observable, so you can skip them.",
    shots: 90000,
    margin: 0.02,
    gates: ["none", "pec"],
    readouts: ["none", "trex"],
    twirlChoice: false,
    twirlDefault: true,
    dd: false,
    glossary: ["pec", "slc", "pauli-noise"],
    debrief: {
      did: "You traded a small, bounded bias for a big cut in sampling cost.",
      cost: "Shots: γ² times more than an unmitigated run for the same error bar.",
      real: "qiskit-addon-slc computes exactly these bounds and local scales for PEC runs on IBM hardware.",
    },
  },
  {
    id: "bench-3",
    number: "2.3",
    title: "Absorb the noise",
    goal: "Get within ±0.02 of the ideal value with 60,000 shots.",
    intro: "Propagated noise absorption moves the inverse noise into the observable, on a classical computer. You measure a new observable instead. Keep more terms for less bias, at the price of classical compute and a larger observable to estimate.",
    shots: 60000,
    margin: 0.02,
    gates: ["none", "pna"],
    readouts: ["none", "trex"],
    twirlChoice: false,
    twirlDefault: true,
    dd: false,
    glossary: ["pna", "pauli-noise"],
    debrief: {
      did: "You shifted the cost of mitigation from quantum shots to classical Pauli propagation.",
      cost: "Classical terms, plus a mild shot overhead from the larger observable.",
      real: "qiskit-addon-pna has mitigated 56 qubit Ising simulations this way.",
    },
  },
  {
    id: "bench-4",
    number: "2.4",
    title: "Know your noise",
    goal: "Get within ±0.01 of the ideal value with 250,000 shots. Every tool is on the bench.",
    intro: "This device also has a small coherent over-rotation on every two qubit gate. A Pauli noise model cannot describe it, so the learner cannot see it. Some switches help here. Some do nothing. Find out which.",
    shots: 250000,
    margin: 0.01,
    gates: ["none", "zne", "pec", "pna"],
    readouts: ["none", "trex", "m3"],
    twirlChoice: true,
    twirlDefault: false,
    dd: true,
    glossary: ["pauli-noise", "pec", "zne"],
    debrief: {
      did: "You made the noise learnable before mitigating it: twirling turns coherent errors into Pauli noise.",
      cost: "Twirling is nearly free. Without it, no amount of shots removes the bias.",
      real: "Twirling and a learned Pauli Lindblad model sit under every mitigation method in Qiskit Runtime.",
    },
  },
];
