# Overhead

**Pay in qubits, time, or shots.**

Overhead is an interactive game for learning quantum error detection, mitigation and correction. Every defence against noise costs something: shots, time, or qubits. Players learn the difference by spending from that ledger.

Built for the Qiskit Fall Fest 2026 hackathon (QuantumGrad), and designed to live on as an open teaching tool.

## Modes

- **Learn**: short interactive primers before each mode.
- **The Check Loom**: error detection with spacetime Pauli checks (qiskit-paulice).
- **The Bias Bench**: error mitigation with ZNE, PEC, SLC, PNA, TREX and NoiseLearnerV3 noise models.
- **The Lattice**: surface code decoding (MWPM, Union-Find) and the threshold lab.
- **Finale**: lattice surgery scheduling (Game of Surface Codes).

## Repository layout

```
apps/web/              React + TypeScript game
packages/core/         Exact physics engine (tableaux, Pauli frames, decoders)
packages/levels/       Level definitions and generated level packs
python/overhead_sim/   Qiskit, Stim and PyMatching generators
python/tests/          Cross-tool verification
notebooks/             Companion notebooks, one per mode
design/                Brand, mockups, diagram sources
docs/                  Plan, methods and model cards
```

## Accuracy

Every number in the game is produced by Qiskit tooling or an exact in-browser model, and cross-checked in CI. See `docs/` for the methods.
