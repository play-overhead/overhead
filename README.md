# Overhead

**Pay in qubits, time, or shots.**

Overhead is an interactive game about quantum error detection, mitigation and correction. Every defence against noise costs something: shots, time, or qubits. Players learn the difference between the three by spending from that ledger, on circuits whose numbers come from Qiskit, its add-ons, Stim, PyMatching and a real IBM Quantum device.

Built for the Qiskit Fall Fest 2026 hackathon (QuantumGrad) by the QCAT Lab, KNUST, and designed to live on as an open teaching tool.

## Play

| Mode | Track | What you do |
|---|---|---|
| Learn | Primers P0 to P3 | Noisy shots, Pauli errors, averages vs bias, stabilizers and a breakable d = 3 surface code |
| The Check Loom | Detection | Thread spacetime Pauli checks through circuits, post-select, hit the T-gate snag, then see qiskit-paulice on real hardware |
| The Bias Bench | Mitigation | ZNE, PEC with shaded lightcones, PNA, TREX, M3, twirling and dynamical decoupling, judged on exact bias and error bars |
| The Lattice | Correction | Decode surface code syndromes by hand against MWPM and Union-Find, then explore the threshold |

Light and dark themes, phone to desktop, installable as an app, works offline.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 34 tests: engine vs Qiskit, PyMatching and Aer
npm run build
```

## Accuracy

Nothing in the game is a hand-tuned number.

- **Engine** (`packages/core`): signed Pauli propagation, spacetime checks, exact Pauli-frame sampling, rotated surface codes, exact MWPM and Union-Find. Matches Qiskit on 200 random Clifford circuits and PyMatching on 540 syndromes.
- **Check Loom**: frame sampler agrees with Qiskit Aer density-matrix simulation within 0.001; Clifford vs T-doped comparison is exact (Aer).
- **Bias Bench**: exact density matrices on a samplomatic-boxed Ising circuit; PEC costs and lightcone trimming from `qiskit-addon-slc`, mitigating observables from `qiskit-addon-pna`. Full PEC reproduces the ideal value exactly.
- **Lattice**: threshold data from PyMatching (code capacity) and Stim (circuit level).
- **Hardware**: `qiskit-paulice` checks on `ibm_kingston` via SamplerV2 (job `dc5m0neq4uuc73aaggu0`).

Regenerate any data set:

```bash
cd python
pip install -r requirements.txt
python -m overhead_sim.fixtures ../packages/core/test/fixtures
python -m overhead_sim.aer_loom data/loom_circuits.json ../apps/web/src/data/aer_loom.json
python -m overhead_sim.threshold ../apps/web/src/data/threshold.json
python -m overhead_sim.bench ../apps/web/src/data/bench.json
python -m overhead_sim.hardware_loom --dry-run     # or without --dry-run, using your saved IBM Quantum account
```

## Repository layout

```
apps/web/              React + TypeScript game (Vite, PWA)
packages/core/         Exact physics engine and tests
python/overhead_sim/   Qiskit, Aer, Paulice, SLC, PNA, Stim and PyMatching pipelines
docs/                  Plans and methods
.github/workflows/     Test and deploy to GitHub Pages
```

## Licence

Apache-2.0
