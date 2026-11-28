"""
Check Loom on real IBM hardware: fidelity against the number of spacetime Pauli checks.

  # 1. Rehearse everything on a fake Heron backend (no account, no QPU time):
  python -m overhead_sim.hardware_loom --dry-run
  # 2. Run on hardware with the account saved in ~/.qiskit (about 2 to 4 QPU minutes):
  python -m overhead_sim.hardware_loom --backend ibm_fez
  python -m overhead_sim.hardware_loom            # least busy Heron device

Writes ../apps/web/src/data/hardware_loom.json (or --out).

Method, following the qiskit-paulice tutorial:
  * payload: a seeded brickwork random Clifford circuit on a 1D chain (H, CZ, SX, S)
  * fidelity of the output stabilizer state from K randomly sampled stabilizers s:
        F = 1/2^n + (1 - 1/2^n) * E_s[<s>]
    each measured by rotating to the Z basis before measure_all
  * qiskit-paulice adds 0, 1, ..., m checks (one CheckedCircuit per count) to every circuit
  * shots are post-selected with CheckedCircuit.get_postselection_method()
  * the same circuits are also sampled on Aer with Paulice's depolarizing model of the
    device, which is the prediction the game compares against the hardware.
Credentials are never read or printed by this script: QiskitRuntimeService() uses your saved account.
"""
import argparse
import datetime as dt
import json
from pathlib import Path

import numpy as np
from qiskit import QuantumCircuit, transpile
from qiskit.quantum_info import Clifford, Pauli
from qiskit_aer import AerSimulator
from qiskit_aer.noise import NoiseModel as AerNoiseModel
from qiskit_aer.noise import ReadoutError, depolarizing_error
from qiskit_paulice import add_pauli_checks
from qiskit_paulice.layout import get_check_qubits
from qiskit_paulice.noise_models import NoiseModel

N = 6
DEPTH = 4
SEED = 1764


def payload():
    rng = np.random.default_rng(SEED)
    c = QuantumCircuit(N)
    c.h(range(N))
    for d in range(DEPTH):
        for i in range(d % 2, N - 1, 2):
            c.cz(i, i + 1)
        for q in range(N):
            if rng.integers(0, 2):
                c.sx(q)
            if rng.integers(0, 2):
                c.s(q)
    return c


def sample_stabilizers(circ, k, rng):
    gens = [Pauli(lbl) for lbl in Clifford(circ).to_labels(mode="S")]  # signed stabilizer generators
    out = []
    while len(out) < k:
        mask = rng.integers(0, 2, N)
        if not mask.any():
            continue
        p = Pauli("I" * N)
        for g, m in zip(gens, mask):
            if m:
                p = p.dot(g)
        out.append(p)
    return out


def measure_in(circ, s: Pauli):
    """Rotate so that measuring Z on s's support measures s; return circuit with measure_all."""
    c = circ.copy()
    for q in range(N):
        x, z = s.x[q], s.z[q]
        if x and z:
            c.sdg(q)
            c.h(q)
        elif x:
            c.h(q)
    c.measure_all()
    return c


def sign_of(s: Pauli):
    lbl = s.to_label()
    if lbl.startswith("-i") or lbl.startswith("i"):
        raise ValueError("stabilizer element is not Hermitian")
    return -1 if lbl.startswith("-") else 1


def choose_chain(backend, cmap):
    target = backend.target
    def qerr(q):
        try:
            return target["measure"][(q,)].error or 0.0
        except Exception:
            return 0.0
    two_q = next((g for g in ("cz", "ecr", "cx") if g in target.operation_names), None)
    def eerr(a, b):
        for e in ((a, b), (b, a)):
            try:
                return target[two_q][e].error or 0.0
            except Exception:
                pass
        return 1.0
    adj = {q: set() for q in range(cmap.size())}
    for a, b in cmap.get_edges():
        adj[a].add(b)
        adj[b].add(a)
    chains = []
    def dfs(path):
        if len(chains) > 4000:
            return
        if len(path) == N:
            chains.append(list(path))
            return
        for nb in adj[path[-1]]:
            if nb not in path:
                dfs(path + [nb])
    for q in range(cmap.size()):
        dfs([q])
    chains.sort(key=lambda ch: sum(qerr(q) for q in ch) + sum(eerr(a, b) for a, b in zip(ch, ch[1:])))
    for ch in chains[:200]:
        try:
            t, a = get_check_qubits(cmap, ch)
            if len(t) >= 2:
                return ch, t, a
        except Exception:
            continue
    raise RuntimeError("no suitable chain found")


def postselect_counts(counts, ps_fn):
    kept = {bs: n for bs, n in counts.items() if not ps_fn(bs).any()}
    return kept


def expectation(counts, s: Pauli):
    """<s> from counts of the measured data register (bit q of the key is qubit q from the right)."""
    tot, acc = 0, 0
    sup = [q for q in range(N) if s.x[q] or s.z[q]]
    for bs, n in counts.items():
        data = bs.split(" ")[-1]  # meas register is the last in Qiskit's key order
        par = sum(int(data[::-1][q]) for q in sup) % 2
        acc += n * (1 - 2 * par)
        tot += n
    return sign_of(s) * acc / tot if tot else float("nan"), tot


def counts_from_pub(pub, creg_names):
    """Rebuild Aer-style keys ('checks meas') from SamplerV2 per-register bitstrings."""
    regs = [getattr(pub.data, name).get_bitstrings() for name in creg_names]
    keys = [" ".join(r[i] for r in reversed(regs)) for i in range(len(regs[0]))]
    out = {}
    for k in keys:
        out[k] = out.get(k, 0) + 1
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="use a fake Heron backend with Aer, no account needed")
    ap.add_argument("--backend", default=None)
    ap.add_argument("--stabilizers", type=int, default=16)
    ap.add_argument("--shots", type=int, default=1000)
    ap.add_argument("--out", default=str(Path(__file__).resolve().parents[2] / "apps/web/src/data/hardware_loom.json"))
    args = ap.parse_args()

    if args.dry_run:
        from qiskit_ibm_runtime.fake_provider import FakeFez
        backend = FakeFez()
        runner = AerSimulator.from_backend(backend)
        mode = "dry-run (FakeFez + Aer)"
    else:
        from qiskit_ibm_runtime import QiskitRuntimeService
        service = QiskitRuntimeService()
        backend = service.backend(args.backend) if args.backend else service.least_busy(operational=True, simulator=False, min_num_qubits=20)
        runner = backend
        mode = "hardware"
    print(f"[overhead] backend {backend.name} ({mode})")

    cmap = backend.coupling_map
    layout, targets, ancillas = choose_chain(backend, cmap)
    print(f"[overhead] chain {layout}, check targets {targets}, ancillas {ancillas}")
    noise = NoiseModel.from_backend(backend, layout, uniform_gate_noise=True)
    targets_v = [layout.index(q) for q in targets]

    base = payload()
    rng = np.random.default_rng(SEED + 1)
    stabs = sample_stabilizers(base, args.stabilizers, rng)

    # Build every circuit: for each stabilizer, Paulice returns 0..m checks.
    variants = None
    jobs = []  # (stab index, n_checks, checked)
    for si, s in enumerate(stabs):
        circ = measure_in(base, s)
        checked_list = add_pauli_checks(circ, targets_v, noise, seed=SEED)
        if variants is None:
            variants = len(checked_list)
        for k, cc in enumerate(checked_list):
            jobs.append((si, k, cc))
    print(f"[overhead] {len(stabs)} stabilizers x {variants} check counts = {len(jobs)} circuits, {args.shots} shots each")

    isa = []
    for _, _, cc in jobs:
        n_anc = cc.circuit.num_qubits - N
        isa.append(transpile(cc.circuit, backend, initial_layout=layout + ancillas[:n_anc], optimization_level=0, seed_transpiler=SEED))

    # Prediction: Aer stabilizer simulation with Paulice's depolarizing model of the device.
    aer_noise = AerNoiseModel()
    two_q = next((g for g in ("cz", "ecr", "cx") if g in backend.target.operation_names), "cz")
    aer_noise.add_all_qubit_quantum_error(depolarizing_error(noise.gate_noise, 2), [two_q])
    p = noise.readout_noise
    aer_noise.add_all_qubit_readout_error(ReadoutError([[1 - p, p], [p, 1 - p]]))
    predictor = AerSimulator(method="stabilizer", noise_model=aer_noise)
    predicted = [predictor.run(c, shots=args.shots, seed_simulator=SEED).result().get_counts() for c in isa]

    # Measured: SamplerV2 on hardware (or on the fake backend for a dry run).
    from qiskit_ibm_runtime import SamplerV2
    sampler = SamplerV2(mode=runner)
    job = sampler.run(isa, shots=args.shots)
    job_id = getattr(job, "job_id", lambda: "local")()
    print(f"[overhead] submitted job {job_id}; waiting for results")
    result = job.result()
    measured = []
    for (si, k, cc), pub in zip(jobs, result):
        names = [r.name for r in cc.circuit.cregs]
        measured.append(counts_from_pub(pub, names))

    def summarise(all_counts):
        rows = []
        for k in range(variants):
            exps, kept, total = [], 0, 0
            for (si, kk, cc), counts in zip(jobs, all_counts):
                if kk != k:
                    continue
                ps = cc.get_postselection_method()
                keep = postselect_counts(counts, ps) if k > 0 else counts
                e, n = expectation(keep, stabs[si])
                exps.append(e)
                kept += n
                total += sum(counts.values())
            exps = np.array(exps)
            f = 1 / 2**N + (1 - 1 / 2**N) * float(np.nanmean(exps))
            se = (1 - 1 / 2**N) * float(np.nanstd(exps, ddof=1) / np.sqrt(np.sum(~np.isnan(exps))))
            rows.append({"checks": k, "fidelity": f, "stderr": se, "acceptance": kept / total})
        return rows

    out = {
        "backend": backend.name,
        "mode": mode,
        "date": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes"),
        "jobId": job_id,
        "layout": layout,
        "checkTargets": targets,
        "ancillas": ancillas,
        "n": N,
        "depth": DEPTH,
        "stabilizers": len(stabs),
        "shots": args.shots,
        "paulice": {"gateNoise": float(noise.gate_noise), "readoutNoise": float(noise.readout_noise)},
        "measured": summarise(measured),
        "predicted": summarise(predicted),
    }
    Path(args.out).write_text(json.dumps(out, indent=1))
    print(f"[overhead] wrote {args.out}")
    for m, pr in zip(out["measured"], out["predicted"]):
        print(f"  {m['checks']} checks: measured F={m['fidelity']:.3f}±{m['stderr']:.3f} kept {m['acceptance']:.2f} | predicted F={pr['fidelity']:.3f} kept {pr['acceptance']:.2f}")


if __name__ == "__main__":
    main()
