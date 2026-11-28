# Overhead: Plan v2 (approved direction, decisions locked)
Supersedes the open questions in Plan v1. Plan v1 still holds for physics models, verification and stack.

## 1. Locked decisions
- **Event**: Qiskit Fall Fest 2026 hackathon, QuantumGrad. (Not related to the qBraid project.)
- **Name**: Overhead. Tagline: *Pay in qubits, time, or shots.*
- **Team**: Elliot plus Claude. Build window about 36 hours from Sat 28 Nov 2026, 20:30 GMT.
- **Beyond the hackathon**: open teaching tool; first pilot with student visitors at the QCAT Lab, KNUST.
- **Themes**: light and dark, both first-class.
- **Local folder**: `Documents/dev/overhead`
- **GitHub**: organisation `overhead-lab`, main repo `overhead-lab/overhead`.

## 2. New: the Learn layer (teaching inside the game)
Rule: nothing appears in a level that has not been taught, and every term is one click from its explanation.

1. **Primers** (60 to 120 s each, interactive, before each mode). The player does something, it reacts, one sentence names it.
   - P0 *Noise is a tax*: flip a qubit on a Bloch-style dial, watch an expectation value drift. Introduces the ledger.
   - P1 *Paulis and parity*: drag X, Y, Z onto a qubit; see what a parity check reports. (Before the Check Loom.)
   - P2 *Averages, not answers*: a shot histogram builds up; an expectation value is the mean, noise biases it. (Before the Bias Bench.)
   - P3 *Stabilizers and syndromes*: a 3-qubit repetition code, then one surface code plaquette. (Before the Lattice.)
2. **Field Guide**: a glossary and concept map. Each entry: one sentence, one live mini-diagram, the formula (optional), and a link to the Qiskit doc or paper. Every underlined term in the game opens its entry in a side sheet.
3. **Debriefs**: after each level, a three-line card. What you did. What it cost. What real hardware teams do.
4. **"How this is computed"** panel per level (model, tool, version, data hash).

## 3. New: QCAT Lab visitor features (post-MVP unless cheap)
- **Visitor mode**: a guided 10-minute path (P0, one level per mode, the threshold moment), large touch targets, auto-reset after idle.
- **Session board**: first name or nickname only, today's ledger scores, cleared daily. No accounts, no personal data kept.
- **Take it home**: QR code at the end that opens the same path online.
- **Instructor mode**: unlock levels, set p, d and budgets, export CSV.

## 4. MVP scope for judging (36 h)
Must ship:
- Brand, design system, light and dark themes.
- Home, campaign map, Field Guide (core entries), Primers P0 to P3.
- Check Loom: 3 levels including Clifford vs T-doped comparison and a Paulice reference.
- Bias Bench: 3 levels covering ZNE, PEC (with sampling-cost readout), SLC and PNA, TREX.
- Lattice: be-the-decoder at d=3 and d=5 with UF and MWPM comparison; threshold lab from precomputed Stim plus PyMatching data.
- Verification: golden tests for tableau, syndromes, decoders.
Stretch, in order: lattice surgery finale; one hardware-measured level; visitor mode; multi-round decoding.

## 5. 36-hour schedule (GMT)
| Block | Window | Output |
|---|---|---|
| 1 | Sat 20:30 to 23:30 | Brand, design system, key screen designs approved; repo on GitHub |
| 2 | Sat 23:30 to Sun 05:00 | Python generators (Paulice, Aer, PNA, SLC, Stim, PyMatching) produce level packs; TS core engine with tests |
| 3 | Sun 05:00 to 06:30 | Sleep or buffer |
| 4 | Sun 06:30 to 13:00 | App shell, themes, Learn layer, Check Loom |
| 5 | Sun 13:00 to 19:00 | Bias Bench, Lattice and threshold lab |
| 6 | Sun 19:00 to Mon 01:00 | Polish, Field Guide content, debriefs, verification panel |
| 7 | Mon 01:00 to 05:00 | Deploy, pitch deck, demo video, README and methods doc |
| 8 | Mon 05:00 onward | Buffer and submission |
Adjust once the exact submission deadline is confirmed.

## 6. Brand direction
- **Mark**: the overbar. In QEC, logical operators are written with a bar over them (X̄, Z̄). The logo is a lowercase "o" with a bar over it: a logical qubit, literally "over head". Simple, correct, ownable.
- **Voice**: calm, precise, a little dry. Short verbs. No hype, no em or en dashes.
- **Type**: Poppins (UI, headings), JetBrains Mono (numbers, small-caps labels).
- **Colour**: neutral paper and graphite bases, one brand accent (cobalt). Three currency colours (shots, time, qubits), a fixed Pauli trio (X, Y, Z), and red only for errors.
- **Inspiration taken, not copied**: restraint, mono micro-labels and large numerals with dimmed decimals (finance app reference); soft pill controls and friendly rounded surfaces (game creator reference); compact stat tiles for the ledger (dashboard reference).

## 7. GitHub workflow
- Org `overhead-lab` (free plan). Teams: `core` (maintainers), `content` (educators, Field Guide), `design`.
- Repo `overhead`, licence Apache-2.0 (same as Qiskit). Default branch `main`, protected: PRs required, CI must pass.
- Branches: `feat/*`, `fix/*`, `content/*`. Conventional commit messages.
- During the hackathon: push to `main` directly for speed, switch on protection right after submission.
