import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { byId } from "../data/glossary";
import { CloseIcon } from "./Icons";
import { play } from "../lib/sound";
import "./Term.css";

/** An underlined term that opens its field guide card in place. */
export function Term({ id, children, chip }: { id: string; children?: ReactNode; chip?: boolean }) {
  const [open, setOpen] = useState(false);
  const e = byId(id);
  if (!e) return <>{children}</>;
  return (
    <>
      <button
        className={chip ? "term-chip" : "term"}
        onClick={() => { setOpen(true); play("tap"); }}
        aria-haspopup="dialog"
      >
        {children ?? e.term}
      </button>
      {open && (
        <div className="term-backdrop" onClick={() => setOpen(false)}>
          <div className="term-sheet card" role="dialog" aria-modal="true" aria-label={e.term} onClick={(ev) => ev.stopPropagation()}>
            <div className="term-sheet-head">
              <span className="label">Field guide · {e.group}</span>
              <button className="icon-btn" aria-label="Close" onClick={() => setOpen(false)} autoFocus>
                <CloseIcon />
              </button>
            </div>
            <h2 className="term-title">{e.term}</h2>
            <p className="term-body">{e.short}</p>
            {e.formula && <div className="term-formula mono">{e.formula}</div>}
            <div className="term-links">
              <Link to={`/guide/${e.id}`} onClick={() => setOpen(false)}>Open in the field guide</Link>
              <a href={e.source.url} target="_blank" rel="noreferrer">Source: {e.source.label}</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
