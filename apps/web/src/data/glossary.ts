/**
 * Field guide entries. Rules: one sentence that a first-year student can follow,
 * an optional formula, and a link to a primary source. No dashes in copy.
 */
export interface Entry {
  id: string;
  term: string;
  group: "Basics" | "Detection" | "Mitigation" | "Correction" | "Fault tolerance";
  short: string;
  formula?: string;
  note?: string;
  related: string[];
  source: { label: string; url: string };
}

export const GLOSSARY: Entry[] = [
  {
    id: "pauli",
    term: "Pauli operator",
    group: "Basics",
    short: "The four basic single qubit operations I, X, Y and Z. Every Pauli noise error is a product of these.",
    formula: "X = bit flip, Z = phase flip, Y = iXZ",
    related: ["stabilizer", "pauli-noise"],
    source: { label: "IBM Quantum Learning: Basics of quantum information", url: "https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information" },
  },
  {
    id: "clifford",
    term: "Clifford gate",
    group: "Basics",
    short: "A gate that maps every Pauli to another Pauli, such as H, S and CNOT. That is why checks can be threaded through them.",
    formula: "H X H = Z,  S X S† = Y",
    related: ["t-gate", "spacetime-check"],
    source: { label: "Qiskit docs: Clifford", url: "https://quantum.cloud.ibm.com/docs/api/qiskit/qiskit.quantum_info.Clifford" },
  },
  {
    id: "t-gate",
    term: "T gate",
    group: "Basics",
    short: "A quarter phase rotation that is not Clifford. It turns an X into a mix of X and Y, so a Pauli check cannot pass through it cleanly.",
    formula: "T X T† = (X + Y) / √2",
    related: ["clifford", "magic-state"],
    source: { label: "IBM Quantum Learning: Fault tolerant quantum computation", url: "https://quantum.cloud.ibm.com/learning/en/courses/foundations-of-quantum-error-correction" },
  },
  {
    id: "expectation",
    term: "Expectation value",
    group: "Basics",
    short: "The average result of measuring an observable over many shots. Most near term algorithms only need this average.",
    formula: "⟨O⟩ = Tr(ρ O)",
    related: ["zne", "pec"],
    source: { label: "Qiskit docs: Estimator primitive", url: "https://quantum.cloud.ibm.com/docs/guides/primitives" },
  },
  {
    id: "stabilizer",
    term: "Stabilizer",
    group: "Correction",
    short: "An operator that leaves every valid code state unchanged. Measuring it reveals errors without revealing the data.",
    formula: "S |ψ⟩ = +|ψ⟩",
    related: ["syndrome", "surface-code"],
    source: { label: "IBM Quantum Learning: Foundations of quantum error correction", url: "https://quantum.cloud.ibm.com/learning/en/courses/foundations-of-quantum-error-correction" },
  },
  {
    id: "syndrome",
    term: "Syndrome",
    group: "Correction",
    short: "The list of stabilizer outcomes that flipped. It points to where an error probably happened.",
    related: ["stabilizer", "decoder"],
    source: { label: "Error Correction Zoo", url: "https://errorcorrectionzoo.org" },
  },
  {
    id: "spacetime-check",
    term: "Spacetime Pauli check",
    group: "Detection",
    short: "A check that couples an ancilla to the circuit at two moments in time. If no error happened in between, the ancilla always reads 0.",
    formula: "P_end = U P_start U†",
    related: ["post-selection", "clifford"],
    source: { label: "Martiel and Javadi-Abhari, Low-overhead error detection with spacetime codes", url: "https://arxiv.org/abs/2504.15725" },
  },
  {
    id: "post-selection",
    term: "Post-selection",
    group: "Detection",
    short: "Keeping only the shots whose checks all read 0. Fidelity goes up, but you pay with the shots you throw away.",
    formula: "shot cost = 1 / acceptance rate",
    related: ["spacetime-check"],
    source: { label: "Qiskit tutorial: Low-overhead error detection with spacetime codes", url: "https://quantum.cloud.ibm.com/docs/tutorials/spacetime-codes" },
  },
  {
    id: "pauli-noise",
    term: "Pauli Lindblad noise model",
    group: "Mitigation",
    short: "A compact description of gate noise as a set of Pauli errors, each with its own rate. NoiseLearnerV3 learns these rates on hardware.",
    formula: "Λ(ρ) = exp(Σₖ λₖ (Pₖ ρ Pₖ − ρ))",
    related: ["pec", "pna"],
    source: { label: "Qiskit docs: Noise learning", url: "https://quantum.cloud.ibm.com/docs/guides/noise-learning" },
  },
  {
    id: "zne",
    term: "Zero noise extrapolation (ZNE)",
    group: "Mitigation",
    short: "Run the circuit at deliberately higher noise, then fit a curve and read off the value at zero noise. Cheap, but the fit can be biased.",
    related: ["expectation", "pec"],
    source: { label: "IBM Quantum Learning: Error mitigation", url: "https://quantum.cloud.ibm.com/docs/guides/error-mitigation-and-suppression-techniques" },
  },
  {
    id: "pec",
    term: "Probabilistic error cancellation (PEC)",
    group: "Mitigation",
    short: "Undo learned noise on average by sampling from an inverse noise channel. Unbiased, but the shot cost grows exponentially with total noise.",
    formula: "shot overhead γ² with γ = exp(2 Σₖ λₖ)",
    related: ["pauli-noise", "slc"],
    source: { label: "Qiskit docs: Error mitigation and suppression", url: "https://quantum.cloud.ibm.com/docs/guides/error-mitigation-and-suppression-techniques" },
  },
  {
    id: "slc",
    term: "Shaded lightcone (SLC)",
    group: "Mitigation",
    short: "A map of how much each error can actually affect your observable. Skip the weak ones to cut PEC's shot cost, at the price of a small, bounded bias.",
    related: ["pec"],
    source: { label: "qiskit-addon-slc", url: "https://quantum.cloud.ibm.com/docs/addons/qiskit-addon-slc" },
  },
  {
    id: "pna",
    term: "Propagated noise absorption (PNA)",
    group: "Mitigation",
    short: "Push the inverse noise through the circuit on a classical computer and fold it into the observable. Shot cost moves to classical compute.",
    related: ["pauli-noise", "pec"],
    source: { label: "qiskit-addon-pna", url: "https://quantum.cloud.ibm.com/docs/addons/qiskit-addon-pna" },
  },
  {
    id: "trex",
    term: "TREX",
    group: "Mitigation",
    short: "Twirled readout error extinction. Randomly flips qubits before measuring so readout errors average into a simple factor you can divide out.",
    related: ["expectation"],
    source: { label: "Qiskit docs: Error mitigation and suppression", url: "https://quantum.cloud.ibm.com/docs/guides/error-mitigation-and-suppression-techniques" },
  },
  {
    id: "surface-code",
    term: "Surface code",
    group: "Correction",
    short: "Qubits on a square grid, checked by X and Z stabilizers on alternating tiles. A distance d patch uses d² data qubits and d² − 1 checks.",
    related: ["stabilizer", "threshold", "decoder"],
    source: { label: "Fowler et al., Surface codes: Towards practical large-scale quantum computation", url: "https://arxiv.org/abs/1208.0928" },
  },
  {
    id: "decoder",
    term: "Decoder",
    group: "Correction",
    short: "The classical algorithm that turns a syndrome into a correction. Minimum weight perfect matching and Union-Find are the two you will race.",
    related: ["syndrome", "surface-code"],
    source: { label: "de Marti i Olius et al., Decoding algorithms for surface codes", url: "https://arxiv.org/abs/2307.14989" },
  },
  {
    id: "threshold",
    term: "Threshold",
    group: "Fault tolerance",
    short: "The physical error rate below which a bigger code gives a lower logical error rate. Above it, adding qubits makes things worse.",
    related: ["surface-code"],
    source: { label: "Google Quantum AI, Quantum error correction below the surface code threshold", url: "https://arxiv.org/abs/2408.13687" },
  },
  {
    id: "magic-state",
    term: "Magic state",
    group: "Fault tolerance",
    short: "A specially prepared resource state that, once consumed, lets a fault tolerant computer apply a T gate.",
    related: ["t-gate", "lattice-surgery"],
    source: { label: "Litinski, A Game of Surface Codes", url: "https://quantum-journal.org/papers/q-2019-03-05-128/" },
  },
  {
    id: "lattice-surgery",
    term: "Lattice surgery",
    group: "Fault tolerance",
    short: "Performing logical operations by merging and splitting surface code patches. Each multi patch measurement costs about d rounds of time.",
    related: ["magic-state", "surface-code"],
    source: { label: "Litinski, A Game of Surface Codes", url: "https://quantum-journal.org/papers/q-2019-03-05-128/" },
  },
];

export const byId = (id: string) => GLOSSARY.find((e) => e.id === id);

GLOSSARY.push(
  {
    id: "twirling",
    term: "Pauli twirling",
    group: "Mitigation",
    short: "Sandwich each gate between random Paulis that cancel out ideally. On average, any gate error becomes a Pauli error, which a noise learner can measure and mitigation can undo.",
    related: ["pauli-noise", "pec"],
    source: { label: "Qiskit docs: Error mitigation and suppression", url: "https://quantum.cloud.ibm.com/docs/guides/error-mitigation-and-suppression-techniques" },
  },
  {
    id: "dd",
    term: "Dynamical decoupling",
    group: "Mitigation",
    short: "Pulses applied to idle qubits that average away slow noise. It only helps where qubits wait. A circuit with no idle time gains nothing.",
    related: ["twirling"],
    source: { label: "Qiskit docs: Error mitigation and suppression", url: "https://quantum.cloud.ibm.com/docs/guides/error-mitigation-and-suppression-techniques" },
  },
  {
    id: "m3",
    term: "M3",
    group: "Mitigation",
    short: "Matrix-free measurement mitigation. Calibrates readout errors and inverts them on the bitstrings you actually observed. For one measured qubit it matches TREX.",
    related: ["trex"],
    source: { label: "mthree documentation", url: "https://qiskit.github.io/qiskit-addon-mthree/" },
  },
);
