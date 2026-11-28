import { useState } from "react";
import { Link, NavLink } from "react-router";
import { Logo } from "./Logo";
import { MenuIcon, MoonIcon, SoundOffIcon, SoundOnIcon, SunIcon, CloseIcon } from "./Icons";
import { useTheme } from "../lib/theme";
import { useSoundSetting } from "../lib/useSound";
import { play } from "../lib/sound";
import "./TopBar.css";

const links = [
  { to: "/", label: "Play", end: true },
  { to: "/learn", label: "Learn" },
  { to: "/guide", label: "Field guide" },
  { to: "/teach", label: "For teachers" },
];

export function TopBar() {
  const { theme, toggle } = useTheme();
  const [soundOn, setSoundOn] = useSoundSetting();
  const [open, setOpen] = useState(false);

  return (
    <header className="topbar">
      <Link to="/" aria-label="Overhead home" onClick={() => play("tap")}>
        <Logo />
      </Link>

      <nav className={`topbar-nav ${open ? "is-open" : ""}`} aria-label="Main">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} onClick={() => { setOpen(false); play("tap"); }}>
            {l.label}
          </NavLink>
        ))}
      </nav>

      <div className="topbar-actions">
        <button
          className="icon-btn"
          aria-label={soundOn ? "Turn sound off" : "Turn sound on"}
          aria-pressed={soundOn}
          onClick={() => setSoundOn(!soundOn)}
        >
          {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
        </button>
        <button
          className="icon-btn"
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => { toggle(); play("tap"); }}
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
        <button className="icon-btn topbar-menu" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>
    </header>
  );
}
