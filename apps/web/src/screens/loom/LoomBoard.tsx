import type { ReactElement } from "react";
import { type Gate, type Pauli, type PauliChar, at } from "@overhead/core";

export interface ThreadView {
  start: number;
  end: number | null; // null: draft that runs to the snag or to the end
  startPauli: Pauli;
  trace: Pauli[]; // Pauli after each op from `start`
  snagAt: number | null; // op index where a T gate stopped the thread
  open: boolean; // opens on the input, no opening gates
  ancillaRow: number;
  draft?: boolean;
}

interface Props {
  ops: Gate[];
  dataQubits: number;
  ancillaRows: number;
  threads: ThreadView[];
  mode: "idle" | "drafting";
  draftStart: number | null;
  hoverSlot: number | null;
  onSlot: (q: number, slot: number) => void;
  onClose: (slot: number) => void;
  onHover: (slot: number | null) => void;
}

const COL = 76, LEFT = 56, TOP = 36, ROW = 62;
const sx = (k: number) => LEFT + k * COL;
const gx = (k: number) => LEFT + (k + 0.5) * COL;
const COLOR: Record<PauliChar, string> = { I: "transparent", X: "var(--pauli-x)", Y: "var(--pauli-y)", Z: "var(--pauli-z)" };
const GATE_LABEL: Record<string, string> = { H: "H", S: "S", Sdg: "S†", T: "T", Tdg: "T†", X: "X", Y: "Y", Z: "Z" };

export function LoomBoard(p: Props) {
  const L = p.ops.length;
  const wy = (q: number) => TOP + q * ROW;
  const ay = (a: number) => TOP + (p.dataQubits + a) * ROW + 12;
  const width = LEFT + L * COL + 72;
  const height = TOP + (p.dataQubits + p.ancillaRows) * ROW + 24;
  const measureX = LEFT + L * COL + 30;

  const pauliBefore = (t: ThreadView, k: number) => (k === t.start ? t.startPauli : t.trace[k - t.start - 1]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: "100%", minWidth: Math.min(width, 640), height: "auto", display: "block", touchAction: "manipulation" }}
      role="group"
      aria-label="Circuit. Time runs left to right."
      onMouseLeave={() => p.onHover(null)}
    >
      {/* Wires */}
      {Array.from({ length: p.dataQubits }, (_, q) => (
        <g key={`w${q}`}>
          <text x={8} y={wy(q) + 5} className="mono" fontSize="13" fill="var(--muted)">q{q}</text>
          <line x1={LEFT - 12} x2={measureX - 18} y1={wy(q)} y2={wy(q)} stroke="var(--line-strong)" strokeWidth="2" />
        </g>
      ))}
      {Array.from({ length: p.ancillaRows }, (_, a) => (
        <g key={`a${a}`}>
          <text x={8} y={ay(a) + 5} className="mono" fontSize="13" fill="var(--shots)">a{a}</text>
          <line x1={LEFT - 12} x2={measureX - 18} y1={ay(a)} y2={ay(a)} stroke="var(--shots)" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.6" />
        </g>
      ))}

      {/* Threads */}
      {p.threads.map((t, i) => {
        const last = t.end ?? (t.snagAt !== null ? t.snagAt + 1 : L);
        const segs: ReactElement[] = [];
        const dy = (i % 2 === 0 ? -1 : 1) * Math.min(i, 1) * 4;
        for (let k = t.start; k < last; k++) {
          const before = pauliBefore(t, k);
          const after = k === t.snagAt ? null : t.trace[k - t.start];
          for (let q = 0; q < p.dataQubits; q++) {
            const c1 = before ? at(before, q) : "I";
            if (c1 !== "I") segs.push(<line key={`b${k}-${q}`} x1={sx(k)} x2={gx(k)} y1={wy(q) + dy} y2={wy(q) + dy} stroke={COLOR[c1]} />);
            const c2 = after ? at(after, q) : "I";
            if (c2 !== "I") segs.push(<line key={`a${k}-${q}`} x1={gx(k)} x2={sx(k + 1)} y1={wy(q) + dy} y2={wy(q) + dy} stroke={COLOR[c2]} />);
          }
        }
        return (
          <g key={`t${i}`} strokeWidth="11" strokeLinecap="round" opacity={t.draft ? 0.4 : 0.5} className="loom-thread">
            {segs}
          </g>
        );
      })}

      {/* Gates */}
      {p.ops.map((g, k) => {
        if ("q" in g) {
          const isT = g.kind === "T" || g.kind === "Tdg";
          return (
            <g key={`g${k}`}>
              <rect x={gx(k) - 18} y={wy(g.q) - 18} width="36" height="36" rx="9" fill={isT ? "var(--shots-soft)" : "var(--surface)"} stroke={isT ? "var(--shots)" : "var(--line-strong)"} strokeWidth="1.5" />
              <text x={gx(k)} y={wy(g.q) + 6} textAnchor="middle" fontSize="15" fontWeight="600" fill={isT ? "var(--shots-ink)" : "var(--ink)"}>{GATE_LABEL[g.kind]}</text>
            </g>
          );
        }
        if (g.kind === "CP") return null;
        const yc = wy(g.c), yt = wy(g.t);
        return (
          <g key={`g${k}`} stroke="var(--ink)" strokeWidth="2" fill="none">
            <line x1={gx(k)} x2={gx(k)} y1={yc} y2={yt + (yt > yc ? (g.kind === "CX" ? 12 : 0) : g.kind === "CX" ? -12 : 0)} />
            <circle cx={gx(k)} cy={yc} r="5" fill="var(--ink)" />
            {g.kind === "CX" ? (
              <>
                <circle cx={gx(k)} cy={yt} r="12" fill="var(--surface)" />
                <line x1={gx(k) - 12} x2={gx(k) + 12} y1={yt} y2={yt} />
                <line x1={gx(k)} x2={gx(k)} y1={yt - 12} y2={yt + 12} />
              </>
            ) : (
              <circle cx={gx(k)} cy={yt} r="5" fill="var(--ink)" />
            )}
          </g>
        );
      })}

      {/* Snags */}
      {p.threads.map((t, i) =>
        t.snagAt !== null ? (
          <g key={`s${i}`} transform={`translate(${gx(t.snagAt) + 22} ${TOP - 26})`}>
            <rect x="-4" y="-2" width="66" height="22" rx="11" fill="var(--error)" />
            <text x="29" y="13" textAnchor="middle" fontSize="12" fontWeight="500" fill="#fff">snag</text>
          </g>
        ) : null,
      )}

      {/* Check endpoints */}
      {p.threads.map((t, i) => {
        if (t.draft) return null;
        const ends: ReactElement[] = [];
        const endP = t.trace[t.end! - t.start - 1];
        const marker = (x: number, P: Pauli, key: string) => {
          const qs = Array.from({ length: p.dataQubits }, (_, q) => q).filter((q) => at(P, q) !== "I");
          return (
            <g key={key}>
              <line x1={x} x2={x} y1={Math.min(...qs.map(wy))} y2={ay(t.ancillaRow)} stroke="var(--shots)" strokeWidth="2" />
              <circle cx={x} cy={ay(t.ancillaRow)} r="5" fill="var(--shots)" />
              {qs.map((q) => (
                <g key={q}>
                  <circle cx={x} cy={wy(q)} r="13" fill={COLOR[at(P, q)]} />
                  <text x={x} y={wy(q) + 5} textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff">{at(P, q)}</text>
                </g>
              ))}
            </g>
          );
        };
        if (!t.open) ends.push(marker(sx(t.start), t.startPauli, "s"));
        else
          ends.push(
            <g key="o">
              <text x={sx(0) - 4} y={ay(t.ancillaRow) - 10} fontSize="11" className="mono" fill="var(--shots-ink)">opens on |0⟩, no gate</text>
            </g>,
          );
        ends.push(marker(sx(t.end!), endP, "e"));
        return (
          <g key={`c${i}`}>
            <line x1={sx(t.start)} x2={measureX - 18} y1={ay(t.ancillaRow)} y2={ay(t.ancillaRow)} stroke="var(--shots)" strokeWidth="2" />
            {ends}
            <rect x={measureX - 18} y={ay(t.ancillaRow) - 14} width="36" height="28" rx="7" fill="var(--surface)" stroke="var(--shots)" />
            <text x={measureX} y={ay(t.ancillaRow) + 5} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--shots-ink)">X</text>
          </g>
        );
      })}

      {/* Close targets while drafting */}
      {p.mode === "drafting" &&
        p.draftStart !== null &&
        Array.from({ length: L + 1 }, (_, k) => k)
          .filter((k) => k > p.draftStart!)
          .map((k) => (
            <g key={`close${k}`}>
              {p.hoverSlot === k && (
                <rect x={sx(k) - 3} y={TOP - 24} width="6" height={p.dataQubits * ROW + 8} rx="3" fill="var(--accent)" opacity="0.5" />
              )}
              <rect
                x={sx(k) - COL / 2 + 4}
                y={TOP - 26}
                width={COL - 8}
                height={p.dataQubits * ROW + 14}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`Close the check at time step ${k}`}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => p.onHover(k)}
                onFocus={() => p.onHover(k)}
                onClick={() => p.onClose(k)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), p.onClose(k))}
              />
            </g>
          ))}

      {/* Open targets */}
      {p.mode === "idle" &&
        Array.from({ length: p.dataQubits }, (_, q) =>
          Array.from({ length: L }, (_, k) => (
            <g key={`slot${q}-${k}`} className="loom-slot">
              <circle cx={sx(k)} cy={wy(q)} r="5" className="loom-slot-dot" />
              <circle
                cx={sx(k)}
                cy={wy(q)}
                r="18"
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`Open a check on q${q} before step ${k + 1}`}
                style={{ cursor: "pointer" }}
                onClick={() => p.onSlot(q, k)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), p.onSlot(q, k))}
              />
            </g>
          )),
        )}

      {/* Time axis */}
      {Array.from({ length: L + 1 }, (_, k) => (
        <text key={`ax${k}`} x={sx(k)} y={height - 4} textAnchor="middle" fontSize="10" className="mono" fill="var(--muted)" opacity="0.7">{k}</text>
      ))}
    </svg>
  );
}
