import type { ModeId } from "../data/campaign";

export function ModeGlyph({ id }: { id: ModeId }) {
  const ink = "var(--ink)";
  switch (id) {
    case "learn":
      return (
        <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
          <circle cx="12" cy="20" r="9" fill="none" stroke={ink} strokeWidth="2" />
          <circle cx="44" cy="20" r="9" fill="none" stroke={ink} strokeWidth="2" />
          <line x1="21" y1="20" x2="35" y2="20" stroke="var(--accent)" strokeWidth="2" />
        </svg>
      );
    case "loom":
      return (
        <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
          <line x1="2" y1="10" x2="54" y2="10" stroke={ink} strokeWidth="2" />
          <line x1="2" y1="30" x2="54" y2="30" stroke={ink} strokeWidth="2" />
          <path d="M14 10 C 22 10, 22 30, 30 30 L 42 30" fill="none" stroke="var(--pauli-x)" strokeWidth="3" />
        </svg>
      );
    case "bench":
      return (
        <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
          <line x1="2" y1="28" x2="54" y2="28" stroke={ink} strokeWidth="2" />
          <rect x="30" y="20" width="14" height="16" rx="3" fill="var(--accent)" opacity="0.2" />
          <circle cx="37" cy="28" r="4" fill="var(--accent)" />
          <circle cx="12" cy="28" r="4" fill="none" stroke={ink} strokeWidth="2" />
        </svg>
      );
    case "lattice":
      return (
        <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
          <rect x="8" y="4" width="16" height="16" fill="var(--pauli-z)" opacity="0.25" />
          <rect x="24" y="20" width="16" height="16" fill="var(--pauli-z)" opacity="0.25" />
          <rect x="24" y="4" width="16" height="16" fill="var(--pauli-x)" opacity="0.25" />
          <rect x="8" y="20" width="16" height="16" fill="var(--pauli-x)" opacity="0.25" />
          <circle cx="24" cy="20" r="3.5" fill={ink} />
          <circle cx="8" cy="4" r="3" fill={ink} />
          <circle cx="40" cy="36" r="3" fill={ink} />
        </svg>
      );
    case "finale":
      return (
        <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
          <rect x="2" y="8" width="16" height="24" rx="3" fill="none" stroke="var(--muted)" strokeWidth="2" />
          <rect x="38" y="8" width="16" height="24" rx="3" fill="none" stroke="var(--muted)" strokeWidth="2" />
          <line x1="18" y1="20" x2="38" y2="20" stroke="var(--muted)" strokeWidth="2" strokeDasharray="3 3" />
        </svg>
      );
  }
}
