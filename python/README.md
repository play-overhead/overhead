# overhead_sim

Python side of Overhead. It generates level data with Qiskit, Stim and PyMatching, and the golden
fixtures that the TypeScript engine in `packages/core` must reproduce.

```bash
pip install -r requirements.txt
python -m overhead_sim.fixtures ../packages/core/test/fixtures
cd .. && npm test
```
