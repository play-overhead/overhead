"""Rotated surface code, built with exactly the same rules as packages/core/src/surface.ts."""
import numpy as np


def surface_code(d: int):
    idx = lambda i, j: j * d + i
    inside = lambda i, j: 0 <= i < d and 0 <= j < d
    checks = []
    for j in range(-1, d):
        for i in range(-1, d):
            t = "X" if (i + j) % 2 == 0 else "Z"
            qs = [idx(a, b) for a, b in [(i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1)] if inside(a, b)]
            if len(qs) == 4:
                checks.append({"type": t, "i": i, "j": j, "qubits": qs})
            elif len(qs) == 2:
                tb = j in (-1, d - 1)
                lr = i in (-1, d - 1)
                if (tb and t == "X") or (lr and t == "Z"):
                    checks.append({"type": t, "i": i, "j": j, "qubits": qs})
    return checks


def check_matrix(d: int, typ: str):
    checks = [c for c in surface_code(d) if c["type"] == typ]
    H = np.zeros((len(checks), d * d), dtype=np.uint8)
    for r, c in enumerate(checks):
        H[r, c["qubits"]] = 1
    return H, checks
