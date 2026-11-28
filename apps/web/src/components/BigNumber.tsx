/** Large tabular number with its trailing digit dimmed, as in the brand board. */
export function BigNumber({ value, digits = 3, size = "clamp(44px, 5vw, 56px)" }: { value: number | null; digits?: number; size?: string }) {
  if (value === null) {
    return <span className="bignum" style={{ fontSize: size, color: "var(--dim-digit)" }}>{"0." + "-".repeat(digits)}</span>;
  }
  const s = value.toFixed(digits);
  return (
    <span className="bignum" style={{ fontSize: size }} aria-label={s}>
      {s.slice(0, -1)}
      <span className="dim">{s.slice(-1)}</span>
    </span>
  );
}
