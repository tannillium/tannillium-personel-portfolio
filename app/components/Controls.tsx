"use client";

import { useEffect, useState } from "react";

type Prefs = { colour: "on" | "off"; motion: "on" | "paused"; sound: "on" | "off" };

function read(): Prefs {
  const d = document.documentElement.dataset;
  return {
    colour: d.colour === "off" ? "off" : "on",
    motion: d.motion === "paused" ? "paused" : "on",
    sound: d.sound === "off" ? "off" : "on",
  };
}

export default function Controls() {
  const [prefs, setPrefs] = useState<Prefs | null>(null);

  useEffect(() => setPrefs(read()), []);

  const set = <K extends keyof Prefs>(key: K, value: Prefs[K]) => {
    document.documentElement.dataset[key] = value;
    try {
      localStorage.setItem(key, value);
    } catch {}
    setPrefs(read());
  };

  const p = prefs ?? { colour: "on", motion: "on", sound: "on" };

  return (
    <div className="controls" aria-label="Display settings" role="group">
      <button
        type="button"
        className="ctl"
        aria-pressed={p.colour === "on"}
        onClick={() => set("colour", p.colour === "on" ? "off" : "on")}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <circle cx="5.5" cy="6" r="3.2" fill="var(--ember)" />
          <circle cx="10.5" cy="6" r="3.2" fill="var(--sage)" />
          <circle cx="8" cy="10.4" r="3.2" fill="var(--fg)" fillOpacity=".55" />
        </svg>
        Colour <span className="ctl-state">{p.colour}</span>
      </button>

      <button
        type="button"
        className="ctl"
        aria-pressed={p.motion === "paused"}
        onClick={() => set("motion", p.motion === "on" ? "paused" : "on")}
      >
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
          {p.motion === "on" ? (
            <>
              <rect x="3.5" y="3" width="3" height="10" rx="1" />
              <rect x="9.5" y="3" width="3" height="10" rx="1" />
            </>
          ) : (
            <path d="M4.5 2.8v10.4c0 .6.7 1 1.2.6l7.6-5.2a.7.7 0 0 0 0-1.2L5.7 2.2c-.5-.4-1.2 0-1.2.6Z" />
          )}
        </svg>
        {p.motion === "on" ? "Pause motion" : "Play motion"}
      </button>

      <button
        type="button"
        className="ctl"
        aria-pressed={p.sound === "on"}
        onClick={() => set("sound", p.sound === "on" ? "off" : "on")}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 6v4h2.6L8.5 13V3L5.1 6z" fill="currentColor" stroke="none" />
          {p.sound === "on" ? <path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.3 3.8a6 6 0 0 1 0 8.4" /> : <path d="M11 6l3.5 4M14.5 6 11 10" />}
        </svg>
        Sound <span className="ctl-state">{p.sound}</span>
      </button>
    </div>
  );
}
