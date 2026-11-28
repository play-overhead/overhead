"""
Exact density-matrix check of the Check Loom with Qiskit Aer.
  python -m overhead_sim.aer_loom data/loom_circuits.json ../apps/web/src/data/aer_loom.json

The circuits come from the TypeScript engine (packages/core), checks included, so Aer
simulates exactly what the game builds. Noise model matches packages/core/src/frame.ts:
depolarizing after every gate with Pauli error probability p1 (one qubit) or p2 (two qubit),
which in Qiskit's convention is depolarizing_error(4/3 p1, 1) and depolarizing_error(16/15 p2, 2);
check readout flips with probability pm. Ancillas start in |+> and are read in the X basis.
"""
import itertools
import json
import sys

import numpy as np
import qiskit
import qiskit_aer
from qiskit import QuantumCircuit
from qiskit.quantum_info import DensityMatrix, Statevector, partial_trace
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel, depolarizing_error

ONE_Q = {"H": "h", "S": "s", "Sdg": "sdg", "X": "x", "Y": "y", "Z": "z", "T": "t", "Tdg": "tdg"}
CP = {"X": "cx", "Y": "cy", "Z": "cz"}


def build(n, ops):
    qc = QuantumCircuit(n)
    for g in ops:
        k = g["kind"]
        if k in ONE_Q:
            getattr(qc, ONE_Q[k])(g["q"])
        elif k == "CX":
            qc.cx(g["c"], g["t"])
        elif k == "CZ":
            qc.cz(g["c"], g["t"])
        elif k == "CP":
            getattr(qc, CP[g["p"]])(g["c"], g["t"])
        else:
            raise ValueError(k)
    return qc


def noise_model(p1, p2):
    nm = NoiseModel()
    nm.add_all_qubit_quantum_error(depolarizing_error(4 * p1 / 3, 1), list(ONE_Q.values()))
    nm.add_all_qubit_quantum_error(depolarizing_error(16 * p2 / 15, 2), ["cx", "cy", "cz"])
    return nm


def final_rho(case, noise):
    n, anc = case["n"], case["ancillas"]
    # |+> on every ancilla, |0> elsewhere, set exactly (no noisy preparation gate).
    labels = ["+" if q in anc else "0" for q in range(n)]
    init = Statevector.from_label("".join(reversed(labels)))
    qc = QuantumCircuit(n)
    qc.set_statevector(init)
    qc.compose(build(n, case["ops"]), inplace=True)
    qc.save_density_matrix()
    sim = AerSimulator(method="density_matrix", noise_model=noise) if noise else AerSimulator(method="density_matrix")
    rho = sim.run(qc).result().data()["density_matrix"]
    # Read ancillas in the X basis: rotate with a noiseless H.
    rot = QuantumCircuit(n)
    for a in anc:
        rot.h(a)
    return DensityMatrix(rho).evolve(rot)


def analyse(case, noise_params):
    n, data, anc = case["n"], case["data"], case["ancillas"]
    pm = noise_params["pm"]
    ideal = Statevector.from_label("0" * len(data)).evolve(build(len(data), case["payload"]))
    clean = final_rho(case, None)
    noisy = final_rho(case, noise_model(noise_params["p1"], noise_params["p2"]))
    # Reference (noiseless) outcome of each check.
    ref = []
    for a in anc:
        p1 = np.real(partial_trace(clean, [q for q in range(n) if q != a]).data[1, 1])
        ref.append(int(round(p1)))
    others = [q for q in range(n) if q not in data and q not in anc]
    keep_rho = None
    acceptance = 0.0
    for bits in itertools.product([0, 1], repeat=len(anc)):
        # Project the ancillas onto |bits>.
        w = 1.0
        for a, b, r in zip(anc, bits, ref):
            w *= (1 - pm) if b == r else pm
        P = np.array([[1]])
        for q in reversed(range(n)):
            if q in anc:
                b = bits[anc.index(q)]
                m = np.diag([1, 0]) if b == 0 else np.diag([0, 1])
            else:
                m = np.eye(2)
            P = np.kron(P, m)
        sub = P @ noisy.data @ P
        red = partial_trace(DensityMatrix(sub), anc + others).data if (anc or others) else sub
        acceptance += w * np.real(np.trace(red))
        keep_rho = w * red if keep_rho is None else keep_rho + w * red
    data_rho = partial_trace(noisy, anc + others) if (anc or others) else noisy
    f_all = float(np.real(ideal.expectation_value(data_rho)))
    f_keep = float(np.real(np.vdot(ideal.data, keep_rho @ ideal.data)) / acceptance)
    return {"fidelityAll": f_all, "fidelityKept": f_keep, "acceptance": float(acceptance), "reference": ref}


def main():
    src = json.load(open(sys.argv[1]))
    out = {"meta": {"qiskit": qiskit.__version__, "qiskit_aer": qiskit_aer.__version__, "method": "density_matrix", "noise": src["noise"]}, "cases": []}
    for case in src["cases"]:
        r = analyse(case, src["noise"])
        r["name"] = case["name"]
        r["labels"] = case["labels"]
        if case.get("frame"):
            r["frameSampler"] = {k: case["frame"][k] for k in ("fidelityAll", "fidelityKept", "acceptance", "shots")}
        out["cases"].append(r)
        print(f"{case['name']:22s} F_all={r['fidelityAll']:.4f}  F_kept={r['fidelityKept']:.4f}  acc={r['acceptance']:.4f}",
              ("| frame " + " ".join(f"{case['frame'][k]:.4f}" for k in ("fidelityAll", "fidelityKept", "acceptance"))) if case.get("frame") else "")
    json.dump(out, open(sys.argv[2], "w"), indent=1)


if __name__ == "__main__":
    main()
