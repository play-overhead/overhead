import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { CloseIcon } from "../../components/Icons";
import { play } from "../../lib/sound";
import { recordLevel } from "../../lib/progress";
import "./Learn.css";

export interface PrimerStep {
  title: string;
  lede: ReactNode;
  body: ReactNode;
  aside?: ReactNode;
}

interface Props {
  id: string;
  code: string;
  name: string;
  steps: PrimerStep[];
  next: { label: string; to: string };
}

/** Shared frame for every primer: progress segments, one idea per step, Back and Next. */
export function Primer({ id, code, name, steps, next }: Props) {
  const [i, setI] = useState(0);
  const nav = useNavigate();
  const step = steps[i];
  const last = i === steps.length - 1;

  return (
    <div className="primer">
      <header className="primer-head">
        <Link to="/learn" className="icon-btn" aria-label="Close primer" onClick={() => play("tap")}>
          <CloseIcon />
        </Link>
        <span className="label">Primer {code} · {name}</span>
        <div className="primer-progress" aria-hidden="true">
          {steps.map((_, k) => (
            <span key={k} className={k < i ? "done" : k === i ? "now" : ""} />
          ))}
        </div>
        <span className="mono muted small">Step {i + 1} of {steps.length}</span>
      </header>

      <div className="row">
        <section className="grow primer-main">
          <div className="primer-copy">
            <h1 className="h1 primer-title">{step.title}</h1>
            <div className="lede">{step.lede}</div>
          </div>
          <div className="card primer-stage" key={i}>{step.body}</div>
          <div className="primer-nav">
            <button className="btn btn-lg" disabled={i === 0} onClick={() => { setI(i - 1); play("tap"); }}>Back</button>
            {last ? (
              <button
                className="btn btn-ink btn-lg"
                onClick={() => {
                  recordLevel(id, 3, { shots: 0, depth: 0, qubits: 0 });
                  play("success");
                  nav(next.to);
                }}
              >
                {next.label}
              </button>
            ) : (
              <button className="btn btn-ink btn-lg" onClick={() => { setI(i + 1); play("tap"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                Next
              </button>
            )}
          </div>
        </section>
        {step.aside && <aside className="side card primer-aside">{step.aside}</aside>}
      </div>
    </div>
  );
}
