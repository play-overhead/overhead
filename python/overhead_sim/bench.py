"""
Bias Bench data: exact mitigated expectation values for one circuit, every technique.
  python -m overhead_sim.bench ../apps/web/src/data/bench.json

Circuit and noise follow the qiskit-addon-slc and qiskit-addon-pna quickstarts:
a 6 qubit Trotterized transverse field Ising chain, <Z> on the middle qubit, boxed with
samplomatic, with a Pauli Lindblad noise model on each two qubit layer (1 and 2 local terms,
seeded random rates standing in for what NoiseLearnerV3 would learn on hardware).

Everything is computed exactly with 64 x 64 density matrices:
  noisy            all learned noise present
  ZNE              all rates multiplied by c (probabilistic error amplification)
  PEC              cancelled terms removed exactly; mean equals the value with only the
                   dropped terms' noise left. Sampling cost gamma^2 from qiskit-addon-slc.
  PEC + SLC        terms dropped by compute_local_scales at each bias tolerance
  PNA              Tr(rho_noisy O~) with O~ from generate_noise_mitigating_observable
  readout          symmetric bit flip pr on the measured qubit; TREX removes the (1 - 2 pr) factor
  twirling off     each RZZ also carries a coherent over-rotation delta that a Pauli model cannot
                   learn; twirling on converts it into a learned ZZ Pauli term.
"""
import json
import sys
from functools import lru_cache

import numpy as np
import qiskit
from qiskit import QuantumCircuit
from qiskit.circuit.library import RZZGate
from qiskit.quantum_info import Operator, Pauli, PauliList, PauliLindbladMap, QubitSparsePauliList, SparsePauliOp
from qiskit_aer.noise import PauliLindbladError
from qiskit_addon_pna import generate_noise_mitigating_observable
from qiskit_addon_slc.bounds import compute_backward_bounds, compute_forward_bounds, compute_local_scales, merge_bounds
from qiskit_addon_slc.utils import generate_noise_model_paulis
from samplomatic.transpiler import generate_boxing_pass_manager
from samplomatic.utils import find_unique_box_instructions

N = 6
STEPS = 3
RX = np.pi / 8
RZZ = -np.pi / 2
RATE_SCALE = 5e-3
DELTA = 0.3  # coherent ZZ over-rotation per RZZ when twirling is off
PR = 0.03  # readout bit flip probability
OBS_Q = N // 2


def tfim():
    c = QuantumCircuit(N)
    for _ in range(STEPS):
        c.rx(RX, range(N))
        c.barrier()
        for s in (0, 1):
            for i in range(s, N - 1, 2):
                c.rzz(RZZ, i, i + 1)
        c.barrier()
    return c


@lru_cache(maxsize=None)
def pauli_matrix(label: str):
    return Pauli(label).to_matrix(sparse=False)


def full_label(sparse_terms, box_qubits):
    """sparse (paulis, local indices) -> full N-qubit Qiskit label (qubit 0 rightmost)."""
    # Local index k refers to the box's qubits in ascending order (verified: full PEC then
    # reproduces the ideal value exactly).
    order = sorted(box_qubits)
    paulis, idx = sparse_terms
    chars = ["I"] * N
    for p, k in zip(paulis, idx):
        chars[N - 1 - order[k]] = p
    return "".join(chars)


class Model:
    """Boxed circuit plus a learned Pauli Lindblad model. With zz_learned, the twirled
    over-rotation is part of the learned model (rates on the ZZ terms of each gate pair)."""

    def __init__(self, zz_learned: bool):
        self.circ = tfim()
        bp = generate_boxing_pass_manager(
            inject_noise_targets="all", inject_noise_strategy="individual_modification",
            inject_noise_site="after", twirling_strategy="active", remove_barriers="never",
        )
        self.boxed = bp.run(self.circ)
        self.nmp = generate_noise_model_paulis(find_unique_box_instructions(self.boxed))
        self.layer_terms = {k: [(t[0], list(t[1])) for t in p.to_sparse_list()] for k, p in self.nmp.items()}
        rng = np.random.default_rng(42)
        base = {k: rng.random(len(p)) * RATE_SCALE for k, p in self.nmp.items()}
        self.steps = []
        for inst in self.boxed.data:
            op = inst.operation
            qs = [self.boxed.find_bit(q).index for q in inst.qubits]
            if op.name == "barrier":
                continue
            if op.name == "box":
                ann = {type(a).__name__: a for a in op.annotations}
                body = QuantumCircuit(N)
                for bi in op.body.data:
                    body.append(bi.operation, [qs[op.body.find_bit(q).index] for q in bi.qubits])
                if "InjectNoise" in ann:
                    inj = ann["InjectNoise"]
                    pairs = [[body.find_bit(q).index for q in bi.qubits] for bi in body.data]
                    self.steps.append(("layer", body, inj.ref, inj.modifier_ref, qs, pairs))
                elif body.size():
                    self.steps.append(("unitary", body))
            else:
                u = QuantumCircuit(N)
                u.append(op, qs)
                self.steps.append(("unitary", u))
        if zz_learned:
            lam_zz = -0.5 * np.log(1 - 2 * np.sin(DELTA / 2) ** 2)  # Pauli twirl of RZZ(delta)
            done = set()
            for st in self.steps:
                if st[0] != "layer" or st[2] in done:
                    continue
                _, _, ref, _, qs, pairs = st
                order = sorted(qs)
                for a, b2 in pairs:
                    want = sorted([order.index(a), order.index(b2)])
                    for k, (paulis, idx) in enumerate(self.layer_terms[ref]):
                        if paulis == "ZZ" and sorted(idx) == want:
                            base[ref][k] += lam_zz
                            break
                    else:
                        raise RuntimeError("ZZ term not in noise model")
                done.add(ref)
        self.coherent = not zz_learned
        self.rates = {
            k: PauliLindbladMap.from_components(base[k], QubitSparsePauliList.from_sparse_list(p.to_sparse_list(), p.num_qubits))
            for k, p in self.nmp.items()
        }
        self.base = base

    def simulate(self, keep, scale=1.0):
        """keep(modifier_ref) -> per-term multiplier on the learned rate (0 = cancelled exactly).
        The coherent over-rotation (twirling off) is never part of the learned model."""
        rho = np.zeros((2**N, 2**N), dtype=complex)
        rho[0, 0] = 1
        for st in self.steps:
            if st[0] == "unitary":
                U = Operator(st[1]).data
                rho = U @ rho @ U.conj().T
                continue
            _, body, ref, mod, qs, pairs = st
            U = Operator(body).data
            rho = U @ rho @ U.conj().T
            if self.coherent:
                c = QuantumCircuit(N)
                for a, b2 in pairs:
                    c.append(RZZGate(DELTA), [a, b2])
                V = Operator(c).data
                rho = V @ rho @ V.conj().T
            for (paulis, idx), l in zip(self.layer_terms[ref], self.base[ref] * keep(mod) * scale):
                if l <= 0:
                    continue
                p = (1 - np.exp(-2 * l)) / 2
                P = pauli_matrix(full_label((paulis, idx), qs))
                rho = (1 - p) * rho + p * (P @ rho @ P)
        return float(np.real(np.trace(rho @ z_obs()))), rho

    def noisy_circuit(self):
        """Circuit with the learned model embedded as PauliLindbladError instructions, for PNA."""
        c = QuantumCircuit(N)
        for st in self.steps:
            if st[0] == "unitary":
                c.compose(st[1], inplace=True)
                continue
            _, body, ref, _, qs, _ = st
            c.compose(body, inplace=True)
            c.append(PauliLindbladError(PauliList([full_label(t, qs) for t in self.layer_terms[ref]]), self.base[ref]), range(N))
        return c


def z_obs():
    zl = ["I"] * N
    zl[N - 1 - OBS_Q] = "Z"
    return pauli_matrix("".join(zl))


def main():
    obs_p = Pauli("I" * N).compose("Z", [OBS_Q])
    obs = SparsePauliOp(obs_p)
    out = {"meta": {"qiskit": qiskit.__version__, "N": N, "steps": STEPS, "observable": f"Z{OBS_Q}", "rateScale": RATE_SCALE,
                    "delta": DELTA, "readoutFlip": PR}, "readoutFactor": 1 - 2 * PR, "twirl": {}}
    for mode in ("on", "off"):
        m = Model(zz_learned=(mode == "on"))
        ideal, _ = Model(zz_learned=True).simulate(lambda mod: 0.0) if mode == "on" else (None, None)
        if mode == "on":
            out["ideal"] = ideal
            out["meta"]["terms"] = int(sum(len(v) for v in m.layer_terms.values()))
            out["meta"]["layers"] = len([s for s in m.steps if s[0] == "layer"])
        noisy, rho = m.simulate(lambda mod: 1.0)
        zne = {str(c): m.simulate(lambda mod: 1.0, scale=c)[0] for c in [1, 1.5, 2, 2.5, 3, 4, 5]}
        fb = compute_forward_bounds(m.boxed, m.nmp, obs_p)
        bb = compute_backward_bounds(m.boxed, m.nmp)
        mb = merge_bounds(m.boxed, fb, bb, m.rates)
        pec = []
        for tol in [0.0, 0.005, 0.01, 0.02, 0.04, 0.08]:
            sc, cost, bias = compute_local_scales(m.boxed, mb, m.rates, bias_tolerance=tol)
            v, _ = m.simulate(lambda mod, sc=sc: 1.0 - np.asarray(sc[mod], dtype=float))
            pec.append({"tol": tol, "mean": v, "gamma2": float(cost), "biasBound": float(bias)})
        pna = []
        nc = m.noisy_circuit()
        for me, mo in [(8, 16), (32, 64), (128, 256), (512, 1024), (2048, 4096)]:
            Ot = generate_noise_mitigating_observable(nc, obs, max_err_terms=me, max_obs_terms=mo, num_processes=1, inject_noise_before=False)
            val = float(np.real(np.trace(rho @ Ot.to_matrix(sparse=False))))
            pna.append({"maxErr": me, "maxObs": mo, "terms": len(Ot), "norm1": float(np.abs(np.real(Ot.coeffs)).sum()), "mean": val})
        out["twirl"][mode] = {"noisy": noisy, "zne": zne, "pec": pec, "pna": pna}
        print(mode, "noisy", round(noisy, 4), "zne", {k: round(v, 4) for k, v in zne.items()})
        for r in pec:
            print("   pec", r["tol"], round(r["mean"], 4), "g2", round(r["gamma2"], 3), "bound", round(r["biasBound"], 4))
        for r in pna:
            print("   pna", r["maxErr"], r["terms"], round(r["norm1"], 3), round(r["mean"], 4))
    print("ideal", out["ideal"])
    json.dump(out, open(sys.argv[1], "w"), indent=1)


if __name__ == "__main__":
    main()
