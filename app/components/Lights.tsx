"use client";

import { useEffect, useRef } from "react";
import { live } from "../lib/eye";
import { play } from "../lib/sound";

const SEARCH_R = 120; // the dim glow round your hand while you look
const LEAD = 0.9; // seconds of waking before the room lights start
const REVEAL = 1.7; // seconds for the room lights to come up
const FALL = 0.8; // seconds for the dark to fall when the eye is pulled shut

// The page opens in the dark with the eye asleep. A faint glow follows your
// hand; finding the eye with it (or pressing any key) wakes it, and the
// lights come up. Pulling the eye shut sets `data-lit="no"` again and the
// dark returns.
export default function Lights() {
  const darkRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const dark = darkRef.current;
    const hint = hintRef.current;
    if (!dark || !hint) return;

    let stop: (() => void) | null = null;

    const run = (fromShut: boolean) => {
      const torch = { x: -999, y: -999, r: SEARCH_R };
      const target = { x: -999, y: -999 };
      let lighting = 0; // 0 dark, then counts up to 1 while the lights come on
      let falling = fromShut ? 0 : 1; // the dark fading in after a shut
      let raf = 0;
      // The hand may already be resting on the eye (after a shut, or when the
      // page loads with the mouse in the middle of the screen): it has to be
      // seen away from the eye first, then come back, for that to count.
      let armed = false;
      live.wakeAt = 0;
      hint.classList.remove("is-gone");

      const onMove = (e: PointerEvent) => {
        if (torch.x <= -999) {
          torch.x = e.clientX;
          torch.y = e.clientY;
        }
        target.x = e.clientX;
        target.y = e.clientY;
      };
      // A key wakes the eye too, for anyone not using a mouse.
      const onKey = () => {
        if (!live.wakeAt && falling >= 1) {
          live.wakeAt = performance.now();
          play("wake");
        }
      };

      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        if (falling < 1) {
          falling = Math.min(1, falling + dt / FALL);
          dark.style.opacity = String(falling);
        }

        if (live.wakeAt > 0) {
          hint.classList.add("is-gone");
          const s = (now - live.wakeAt) / 1000;
          // The light grows out from where the eye was found.
          torch.x += (target.x - torch.x) * Math.min(1, dt * 6);
          torch.y += (target.y - torch.y) * Math.min(1, dt * 6);
          if (s < LEAD) {
            const e = 1 - Math.pow(1 - s / LEAD, 3);
            torch.r = SEARCH_R + e * Math.min(window.innerWidth, window.innerHeight) * 0.75;
          } else {
            lighting = Math.min(1, (s - LEAD) / REVEAL);
            const e = 1 - Math.pow(1 - lighting, 3);
            torch.r = SEARCH_R + Math.min(window.innerWidth, window.innerHeight) * 0.75 + e * Math.hypot(window.innerWidth, window.innerHeight) * 1.2;
            dark.style.opacity = String(1 - Math.max(0, (lighting - 0.6) / 0.4));
            if (lighting >= 1) {
              root.dataset.lit = "yes";
              live.wakeAt = 0;
              cleanup();
              return;
            }
          }
        } else {
          torch.x += (target.x - torch.x) * 0.3;
          torch.y += (target.y - torch.y) * 0.3;
          torch.r = SEARCH_R + Math.sin(now / 900) * 6;
          // Judged only once the hand's real position is known.
          if (live.ready && falling >= 1 && target.x > -999) {
            const d = Math.hypot(target.x - live.x, target.y - live.y);
            if (!armed && d > live.radius * 1.6) armed = true;
            if (armed && d < live.radius) {
              live.wakeAt = now;
              play("wake"); // heard only once the page has had a tap: browser rule
            }
          }
        }

        dark.style.setProperty("--lx", `${torch.x}px`);
        dark.style.setProperty("--ly", `${torch.y}px`);
        dark.style.setProperty("--lr", `${torch.r}px`);
        raf = requestAnimationFrame(tick);
      };

      const cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("keydown", onKey);
        stop = null;
      };

      dark.style.opacity = String(falling);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("keydown", onKey);
      raf = requestAnimationFrame(tick);
      stop = cleanup;
    };

    if (root.dataset.lit !== "yes") run(false);

    // The big eye pulled shut turns the lights back off.
    const observer = new MutationObserver(() => {
      if (root.dataset.lit === "no" && !stop) run(true);
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-lit"] });

    return () => {
      observer.disconnect();
      stop?.();
    };
  }, []);

  return (
    <>
      <div ref={darkRef} className="darkness" aria-hidden="true" />
      <p ref={hintRef} className="dark-hint">
        Something is asleep in the dark. Find it
      </p>
    </>
  );
}
