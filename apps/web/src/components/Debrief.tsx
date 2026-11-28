import { play } from "../lib/sound";

interface Props {
  title: string;
  lines: { did: string; cost: string; real: string };
  onClose: () => void;
  next: { label: string; onClick: () => void };
}

/** Three line debrief after a level: what you did, what it cost, what real teams do. */
export function Debrief({ title, lines, onClose, next }: Props) {
  return (
    <div className="term-backdrop debrief-backdrop" onClick={onClose}>
      <div className="card debrief" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <span className="label">Debrief</span>
        <h2 className="term-title">{title}</h2>
        <dl className="debrief-list">
          <div><dt>What you did</dt><dd>{lines.did}</dd></div>
          <div><dt>What it cost</dt><dd>{lines.cost}</dd></div>
          <div><dt>On real hardware</dt><dd>{lines.real}</dd></div>
        </dl>
        <div className="debrief-actions">
          <button className="btn" onClick={() => { play("tap"); onClose(); }}>Stay here</button>
          <button className="btn btn-primary" onClick={() => { play("tap"); next.onClick(); }} autoFocus>{next.label}</button>
        </div>
      </div>
    </div>
  );
}
