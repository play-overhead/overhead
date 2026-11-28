"""
Generate golden fixtures that the TypeScript engine must reproduce.
  python -m overhead_sim.fixtures <out_dir>
1. pauli_propagation.json: random Clifford circuits and Paulis, evolved by Qiskit (U P U†).
2. mwpm_surface.json: random X error syndromes on d = 3, 5, 7, decoded by PyMatching.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pymatching
import qiskit
from qiskit import QuantumCircuit
from qiskit.quantum_info import Pauli

from .surface import check_matrix, surface_code

GATES_1Q = ["H", "S", "Sdg", "X", "Y", "Z"]


def ts_label(p: Pauli, n: int) -> str:
    """Qiskit labels put qubit 0 on the right. Ours put qubit 0 on the left, with an explicit sign."""
    lab = p.to_label()
    sign = "+"
    if lab.startswith("-"):
        sign, lab = "-", lab[1:]
    elif lab.startswith("+"):
        lab = lab[1:]
    if lab.startswith("i") or lab.startswith("-i"):
        raise ValueError("non Hermitian")
    return sign + lab[::-1]


def pauli_fixtures(rng, count=200):
    cases = []
    for _ in range(count):
        n = int(rng.integers(2, 6))
        qc = QuantumCircuit(n)
        ops = []
        for _ in range(int(rng.integers(1, 16))):
            if rng.random() < 0.6:
                g = GATES_1Q[int(rng.integers(len(GATES_1Q)))]
                q = int(rng.integers(n))
                getattr(qc, g.lower())(q)
                ops.append({"kind": g, "q": q})
            else:
                c, t = (int(x) for x in rng.choice(n, 2, replace=False))
                g = "CX" if rng.random() < 0.6 else "CZ"
                (qc.cx if g == "CX" else qc.cz)(c, t)
                ops.append({"kind": g, "c": c, "t": t})
        lab = "".join("IXYZ"[int(k)] for k in rng.integers(0, 4, n))
        if set(lab) == {"I"}:
            lab = "X" + lab[1:]
        p = Pauli(lab[::-1])
        out = p.evolve(qc, frame="s")  # Schrödinger frame: U P U†
        cases.append({"n": n, "ops": ops, "pauli": "+" + lab, "expected": ts_label(out, n)})
    return cases


def mwpm_fixtures(rng):
    out = []
    for d in (3, 5, 7):
        HZ, checks = check_matrix(d, "Z")
        all_checks = surface_code(d)
        ids = [k for k, c in enumerate(all_checks) if c["type"] == "Z"]
        m = pymatching.Matching.from_check_matrix(HZ)
        for p in (0.03, 0.08, 0.12):
            for _ in range(60):
                err = (rng.random(d * d) < p).astype(np.uint8)
                syn = (HZ @ err) % 2
                corr = m.decode(syn)
                residual = (err + corr) % 2
                logical_fail = int(residual[[i for i in range(d)]].sum() % 2)  # row 0 = logical Z
                out.append({
                    "d": d,
                    "errors": err.tolist(),
                    "defects": [ids[r] for r in np.flatnonzero(syn)],
                    "weight": int(corr.sum()),
                    "logicalFail": logical_fail,
                })
    return out


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "fixtures")
    out.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(2026)
    meta = {"qiskit": qiskit.__version__, "pymatching": pymatching.__version__, "seed": 2026}
    (out / "pauli_propagation.json").write_text(json.dumps({"meta": meta, "cases": pauli_fixtures(rng)}))
    (out / "mwpm_surface.json").write_text(json.dumps({"meta": meta, "cases": mwpm_fixtures(rng)}))
    codes = {d: surface_code(d) for d in (3, 5, 7)}
    (out / "surface_layout.json").write_text(json.dumps({"meta": meta, "codes": codes}))
    print("fixtures written to", out)


if __name__ == "__main__":
    main()
