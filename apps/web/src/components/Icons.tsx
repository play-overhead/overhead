const base = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const MoonIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...base} aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
);
export const SunIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...base} aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></svg>
);
export const SoundOnIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...base} aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></svg>
);
export const SoundOffIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...base} aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" /><path d="M17 9l5 6M22 9l-5 6" /></svg>
);
export const BackIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...base} aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
);
export const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...base} strokeWidth={2} aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const MenuIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...base} aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" {...base} strokeWidth={2.4} aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
);
