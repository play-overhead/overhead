# Overhead

**Pay in qubits, time, or shots.**

Overhead is an interactive game about quantum error detection, mitigation and correction, built for the Qiskit Fall Fest 2026 hackathon (QuantumGrad) by the QCAT Lab, KNUST.

- **Play now:** [play-overhead.github.io/overhead](https://play-overhead.github.io/overhead/) (phone or desktop, installable, works offline)
- **Run the physics end to end:** [`notebooks/overhead_walkthrough.ipynb`](notebooks/overhead_walkthrough.ipynb)
- **Five minute demo script:** [`docs/demo-script.md`](docs/demo-script.md)

## The problem

Noisy quantum computers give wrong answers, and there are three families of fixes: error detection, error mitigation and error correction. Students meet them as three definitions in a textbook and routinely mix them up. The hard part is not the vocabulary. It is the trade off underneath: each fix costs something different, and that cost decides when it is worth using and why large, fault tolerant machines are so hard to build.

## Our approach

**One idea runs through the whole game: every fix spends a currency.**

| Currency | Who spends it | How the cost grows |
|---|---|---|
| Shots | Mitigation multiplies them; detection discards them | Exponentially with the noise removed |
| Time | Check gates, repeated rounds of correction | With circuit depth and rounds |
| Qubits | Check ancillas; about 2d² physical qubits per logical qubit | Polynomially, and it stops the exponential |

Players carry a ledger of all three. They learn the difference between the tracks by watching which column drains, and how fast.

### The three tracks

**Detection: the Check Loom.** Players thread spacetime Pauli checks through a circuit and watch each gate rewrite the Pauli (X becomes Y at an S gate, CNOTs spread it). Shots whose checks fire are discarded. Most placements make fidelity worse, because a check's own gates add noise. A T gate snags X and Y threads, which is how the game answers the brief's Clifford only versus T doped comparison. Level 1.4 shows qiskit-paulice on real IBM hardware.

**Mitigation: the Bias Bench.** Players combine ZNE (with fit and noise factor choices), PEC, PEC with shaded lightcones, PNA, TREX, M3, Pauli twirling and dynamical decoupling to land an expectation value inside a target band within a shot budget. Runs are judged on each method's exact bias plus a 2σ error bar, so a medal rewards the method, not a lucky draw.

**Correction: the Lattice.** Players decode surface code syndromes by hand at distance 3 and 5, then race exact minimum weight perfect matching and Union-Find on the same syndrome. The threshold lab shows logical against physical error rate for d = 3, 5 and 7, under code capacity and circuit level noise.

Four two minute primers teach every idea before it appears, and every term opens a one sentence field guide card.

### The physics, and the tools behind it

| Track | Model | Tools |
|---|---|---|
| Detection | Exact Pauli frame sampling of noisy Clifford circuits (depolarizing noise after every gate, readout flips); fidelity from output stabilizers | Qiskit, Qiskit Aer (density matrix), qiskit-paulice, Qiskit Runtime SamplerV2 |
| Mitigation | 6 qubit Trotterized Ising chain boxed with samplomatic; Pauli Lindblad noise per layer; exact 64 x 64 density matrices | qiskit-addon-slc, qiskit-addon-pna, samplomatic, Qiskit |
| Correction | Rotated surface code; exact MWPM and Union-Find in the browser; circuit level memory experiments | Stim, PyMatching |

### Key results

| Result | Value | Source |
|---|---|---|
| Best two checks on the Loom circuit | fidelity 0.926 → 0.961, 88% of shots kept | Qiskit Aer, exact |
| Effect of one T gate on the best checks | ceiling 0.961 → 0.950 | Qiskit Aer, exact |
| qiskit-paulice on **ibm_kingston** | fidelity 0.872 → 0.917 with 4 checks, 82% of shots kept (model predicted 0.933 with none) | SamplerV2, job `dc5m0neq4uuc73aaggu0` |
| PEC with a shaded lightcone | sampling cost γ² 7.60 → 4.92, exact bias 0.003 | qiskit-addon-slc |
| Mitigation without twirling | every method stays about 0.018 off, whatever the shot count | exact density matrices |
| Surface code threshold | about 10% (code capacity), about 0.7% (circuit level) | PyMatching, Stim |

### Accuracy

Nothing in the game is a hand tuned number. The in-browser engine (`packages/core`) is tested on every push:

- Pauli propagation matches Qiskit on 200 random Clifford circuits.
- The MWPM decoder matches PyMatching's matching weight on 540 surface code syndromes.
- The noisy circuit sampler agrees with Qiskit Aer density matrix simulation within 0.001.
- Full PEC with our noise model reproduces the ideal value exactly, a term by term check against qiskit-addon-slc.

Each level's "How this is computed" panel says what is simulated, what is exact and what ran on hardware.

## How to run

**Play:** open [play-overhead.github.io/overhead](https://play-overhead.github.io/overhead/). No install or account needed.

**Run the game locally** (Node 20 or later):

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 34 tests: engine vs Qiskit, PyMatching and Aer
npm run build
```

**Run the notebook** (Python 3.11 or later, no IBM account needed):

```bash
cd python
pip install -r requirements.txt
cd ../notebooks
jupyter notebook overhead_walkthrough.ipynb
```

It reproduces detection (Aer), the hardware results, mitigation (SLC, ZNE, twirling) and both thresholds (PyMatching, Stim) in under a minute.

**Regenerate the game's data:**

```bash
cd python
python -m overhead_sim.fixtures ../packages/core/test/fixtures
python -m overhead_sim.aer_loom data/loom_circuits.json ../apps/web/src/data/aer_loom.json
python -m overhead_sim.threshold ../apps/web/src/data/threshold.json
python -m overhead_sim.bench ../apps/web/src/data/bench.json
python -m overhead_sim.hardware_loom --dry-run   # rehearsal on a fake Heron backend
python -m overhead_sim.hardware_loom             # real run with your saved IBM Quantum account
```

## Demo

- Live game: [play-overhead.github.io/overhead](https://play-overhead.github.io/overhead/)
- Notebook that runs end to end: [`notebooks/overhead_walkthrough.ipynb`](notebooks/overhead_walkthrough.ipynb)
- Timed five minute walkthrough: [`docs/demo-script.md`](docs/demo-script.md)
- Suggested route: Learn P0, Check Loom 1.2, Bias Bench 2.4, the threshold lab, then Check Loom 1.4 on real hardware.

## What we would do next

1. **Pilot at the QCAT Lab, KNUST.** Run the ten minute visitor path with student visitors and measure learning with a short before and after concept quiz.
2. **Learned noise from hardware.** Run NoiseLearnerV3 on an IBM device so the Bias Bench uses real learned rates instead of seeded ones.
3. **Lattice surgery finale.** Schedule logical operations on a patch layout under a time budget, following Litinski's Game of Surface Codes.
4. **Multi round decoding.** Add measurement errors to the Lattice so players decode in space and time.
5. **More codes.** Color codes and qLDPC codes such as the gross code, alongside the surface code.
6. **Classroom tools.** Instructor mode with custom parameters and CSV export, and translations.

## AI assistance

We used Claude (Anthropic) as an AI assistant throughout this project.

The team owned the project: choosing the challenge, the audience and the QCAT Lab pilot, setting the requirements (accuracy first, no generic game look, light and dark themes, an installable app, sound), choosing the visual inspiration and approving the brand, making the design and scope decisions, reviewing the output, and running the experiment on IBM Quantum hardware.

Claude helped draft the concept and plan, proposed screen designs, level designs and copy, wrote much of the code (the TypeScript engine, the React screens and the Python pipelines), and drafted the pitch deck and documentation, all under the team's direction and review. We did not take its physics on trust: every result is checked against independent tools (Qiskit, Qiskit Aer, PyMatching, Stim) by automated tests and by the notebook above.

## Repository layout

```
apps/web/              React + TypeScript game (Vite, installable web app)
packages/core/         Exact physics engine and its tests
python/overhead_sim/   Qiskit, Aer, Paulice, SLC, PNA, Stim and PyMatching pipelines
notebooks/             End to end walkthrough notebook
docs/                  Plans and the demo script
```

## Team and licence

Elliot Amponsah, QCAT Lab, Kwame Nkrumah University of Science and Technology (KNUST).

Apache-2.0
