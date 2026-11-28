interface Props {
  size?: number;
  withWord?: boolean;
  barColor?: string;
}

/** The Overhead mark: a qubit with a bar over its head, the notation for a logical operator. */
export function Mark({ size = 28, barColor = "var(--accent)" }: { size?: number; barColor?: string }) {
  return (
    <svg width={size} height={(size * 112) / 96} viewBox="0 0 96 112" aria-hidden="true">
      <rect x="16" y="4" width="64" height="12" rx="6" fill={barColor} />
      <circle cx="48" cy="70" r="31" fill="none" stroke="currentColor" strokeWidth="13" />
    </svg>
  );
}

export function Logo({ size = 26, withWord = true, barColor }: Props) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, color: "var(--ink)" }}>
      <Mark size={size} barColor={barColor} />
      {withWord && (
        <span style={{ fontSize: size * 0.85, fontWeight: 600, letterSpacing: "-0.03em" }}>overhead</span>
      )}
    </span>
  );
}
