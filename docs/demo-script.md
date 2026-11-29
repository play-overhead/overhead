# Overhead: 5 minute demo script

Live game: https://play-overhead.github.io/overhead/ · Deck: 12 slides, speaker notes match this script.

**Before you start:** open the game in one tab (light mode, sound on, progress reset from For teachers). Pre-open Check Loom 1.2, Bias Bench 2.4, Lattice lab and Loom 1.4.

| Time | Slide | Say | Show |
|---|---|---|---|
| 0:00 | Cover | Every right answer from a noisy quantum computer has a price: qubits, time, or shots. | Deck |
| 0:20 | Problem | Three fixes, and learners mix them up. The brief asks us to separate correction from mitigation. | Deck |
| 0:40 | One idea | One ledger, three currencies. You watch which column drains. | Deck |
| 1:05 | The game | Primers first, then three modes, ten levels and a lab. Light, dark, phone, offline. | Home screen, tap a field guide term |
| 1:20 | Detection | Open a Z check on q1 at the start, close at the end; X turns into Y at S. 568 of 660 single checks make things worse. Best pair: 0.926 to 0.961. One T gate drops the ceiling to 0.950. | Loom 1.2 live, then the Aer table on 1.3 |
| 2:05 | Mitigation | Linear ZNE is biased by 0.16; exponential by 0.008. Shaded lightcones cut PEC's γ² from 7.6 to 4.9. Without twirling, every method is stuck: the coherent error is invisible to the model. | Bench 2.4: toggle twirling, run PNA |
| 2:50 | Correction | Pair to the wrong edge and you complete a logical chain. Threshold near 10% (code capacity) and 0.7% (circuit level, Stim). | Lattice lab, Stim tab, slide p |
| 3:30 | Hardware | ibm_kingston: 0.872 to 0.917 with four Paulice checks, 82% of shots kept. The model said 0.933. | Loom 1.4: bet 4, reveal |
| 4:00 | Accuracy | Matches Qiskit, PyMatching and Aer; full PEC exact to 12 decimals; 34 tests on every push. | Deck |
| 4:20 | Qiskit | Paulice, SLC, PNA, samplomatic, Runtime, Aer, Qiskit 2.6, Stim and PyMatching. Caveat: Bench noise rates are seeded; NoiseLearnerV3 on hardware is next. | Deck |
| 4:35 | Design | One object, one ledger, one goal per screen. The game says when it approximates. | Deck |
| 4:50 | Next | QCAT pilot with a before and after quiz, learned noise, the lattice surgery finale. Play it now. | Deck, QR or link |

**Likely questions**
- *Is the in-browser simulation exact?* For Clifford circuits, yes: Pauli frame sampling, checked against Aer within 0.001. T-gate levels use exact Aer numbers.
- *Why judge on bias plus 2σ?* So a medal reflects the method, not one lucky draw.
- *Why did hardware fall below the model?* Published error rates miss crosstalk, drift and leakage; that gap is the case for detection.
