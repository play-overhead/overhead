"""
Threshold data for the Lattice threshold lab.
  python -m overhead_sim.threshold ../apps/web/src/data/threshold.json

1. Code capacity: independent X errors with probability p on data qubits, perfect checks,
   decoded with PyMatching (MWPM) on exactly the code the game draws (overhead_sim.surface).
2. Circuit level: Stim's rotated surface code memory experiment (d rounds) with
   depolarizing noise p after every gate, on reset and before measurement, decoded with
   PyMatching from Stim's detector error model.
Error bars are 1 sigma binomial.
"""
import json
import sys

import numpy as np
import pymatching
import stim

from .surface import check_matrix


def binom(k, n):
    p = k / n
    return p, float(np.sqrt(max(p * (1 - p), 1e-12) / n))


def code_capacity(ds=(3, 5, 7), ps=None, shots=40000, seed=5):
    ps = ps or [0.02, 0.04, 0.06, 0.08, 0.09, 0.10, 0.11, 0.12, 0.14, 0.16]
    rng = np.random.default_rng(seed)
    out = {}
    for d in ds:
        H, _ = check_matrix(d, "Z")
        m = pymatching.Matching.from_check_matrix(H)
        rows = []
        for p in ps:
            E = (rng.random((shots, d * d)) < p).astype(np.uint8)
            C = m.decode_batch((E @ H.T) % 2)
            fails = int((((E + C) % 2)[:, :d].sum(1) % 2).sum())  # odd overlap with logical Z (row 0)
            pl, err = binom(fails, shots)
            rows.append({"p": p, "pl": pl, "err": err, "shots": shots})
        out[str(d)] = rows
    return out


def circuit_level(ds=(3, 5, 7), ps=None, shots=40000):
    ps = ps or [0.002, 0.004, 0.006, 0.008, 0.010, 0.012, 0.015]
    out = {}
    for d in ds:
        rows = []
        for p in ps:
            c = stim.Circuit.generated(
                "surface_code:rotated_memory_x",
                distance=d,
                rounds=d,
                after_clifford_depolarization=p,
                after_reset_flip_probability=p,
                before_measure_flip_probability=p,
                before_round_data_depolarization=p,
            )
            dem = c.detector_error_model(decompose_errors=True)
            m = pymatching.Matching.from_detector_error_model(dem)
            det, obs = c.compile_detector_sampler(seed=11).sample(shots, separate_observables=True)
            pred = m.decode_batch(det)
            fails = int(np.sum(np.any(pred != obs, axis=1)))
            pl, err = binom(fails, shots)
            rows.append({"p": p, "pl": pl, "err": err, "shots": shots})
        out[str(d)] = rows
    return out


def main():
    out = {
        "meta": {"stim": stim.__version__, "pymatching": pymatching.__version__},
        "codeCapacity": code_capacity(),
        "circuitLevel": circuit_level(),
    }
    json.dump(out, open(sys.argv[1], "w"), indent=1)
    for k in ("codeCapacity", "circuitLevel"):
        print(k)
        for d, rows in out[k].items():
            print(" d", d, " ".join(f"{r['p']}:{r['pl']:.4f}" for r in rows))


if __name__ == "__main__":
    main()
