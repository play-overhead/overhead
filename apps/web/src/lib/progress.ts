/** Local progress and ledger. Stays on this device only; no accounts, no personal data. */
export interface Ledger {
  shots: number;
  depth: number;
  qubits: number;
}

export interface Progress {
  completed: Record<string, { medal: 0 | 1 | 2 | 3 }>;
  ledger: Ledger;
}

const KEY = "overhead.progress.v1";
const EMPTY: Progress = { completed: {}, ledger: { shots: 0, depth: 0, qubits: 0 } };

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return EMPTY;
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

export function completedIn(p: Progress, prefix: string): number {
  return Object.keys(p.completed).filter((k) => k.startsWith(prefix)).length;
}

export function formatCount(n: number): string {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return n.toLocaleString("en-US");
}

/** Record a finished level: keep the best medal, add this run's spend to the ledger. */
export function recordLevel(id: string, medal: 0 | 1 | 2 | 3, spend: Ledger): void {
  const p = loadProgress();
  const prev = p.completed[id]?.medal ?? 0;
  p.completed = { ...p.completed, [id]: { medal: Math.max(prev, medal) as 0 | 1 | 2 | 3 } };
  p.ledger = {
    shots: p.ledger.shots + spend.shots,
    depth: p.ledger.depth + spend.depth,
    qubits: Math.max(p.ledger.qubits, spend.qubits),
  };
  saveProgress(p);
}
