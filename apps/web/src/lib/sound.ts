/**
 * Overhead sound engine. All sounds are synthesised with the Web Audio API,
 * so there are no audio files to load and everything works offline.
 * Design rule: short, quiet, mechanical. Sound confirms an action; it never decorates.
 */

export type Cue =
  | "tap" // any button press
  | "place" // a check, module or pairing snaps into place
  | "valid" // a check propagates correctly / a move is legal
  | "invalid" // a move is not allowed
  | "detect" // a syndrome lights up
  | "discard" // a shot is filtered out
  | "success" // level passed
  | "fail"; // logical error / level failed

const KEY = "overhead.sound";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = readEnabled();
const listeners = new Set<(on: boolean) => void>();

function readEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", peak = 1, endFreq?: number) {
  const c = ctx!;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(master!);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

function noiseTick(start: number, dur: number, peak = 0.5) {
  const c = ctx!;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 2400;
  const g = c.createGain();
  g.gain.value = peak;
  src.connect(filter).connect(g).connect(master!);
  src.start(start);
}

export function play(cue: Cue): void {
  if (!enabled) return;
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime + 0.005;
  switch (cue) {
    case "tap":
      noiseTick(t, 0.025, 0.35);
      break;
    case "place":
      noiseTick(t, 0.03, 0.4);
      tone(520, t, 0.08, "triangle", 0.5);
      break;
    case "valid":
      tone(660, t, 0.09, "sine", 0.6);
      tone(990, t + 0.07, 0.12, "sine", 0.5);
      break;
    case "invalid":
      tone(220, t, 0.16, "triangle", 0.5, 180);
      break;
    case "detect":
      tone(1320, t, 0.06, "sine", 0.35);
      break;
    case "discard":
      noiseTick(t, 0.02, 0.2);
      break;
    case "success":
      tone(523.25, t, 0.18, "sine", 0.5);
      tone(659.25, t + 0.09, 0.18, "sine", 0.5);
      tone(783.99, t + 0.18, 0.32, "sine", 0.55);
      break;
    case "fail":
      tone(330, t, 0.18, "triangle", 0.45, 262);
      tone(247, t + 0.14, 0.26, "triangle", 0.4, 196);
      break;
  }
}

export function isSoundOn(): boolean {
  return enabled;
}

export function setSound(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l(on));
  if (on) play("tap");
}

export function onSoundChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
