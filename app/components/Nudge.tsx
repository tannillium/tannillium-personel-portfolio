"use client";

import { useEffect, useRef } from "react";

// A small pixel speech bubble that points at one of the floating objects and
// suggests playing with it. It starts a few seconds after the lights come up,
// moves from object to object, and goes away for good once any object is
// picked up (remembered across visits).
const LINES: Record<string, string> = {
  flashlight: "Psst… shine me at the eye",
  cat: "Bet you can't catch me",
  satellite: "Grab me. Throw me at the eye",
};
const ORDER = ["flashlight", "cat", "satellite"];
const FIRST_DELAY = 3500; // ms after the lights come up
const EACH = 4500; // ms per object
const STORE = "nudged";

export default function Nudge() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const bubble = ref.current;
    if (!bubble) return;
    try {
      if (localStorage.getItem(STORE)) return;
    } catch {}
    const root = document.documentElement;

    let raf = 0;
    let timer = 0;
    let index = -1;
    let target: HTMLElement | null = null;
    let done = false;

    let start = 0;
    // Stop everything; `seen` also remembers it so it never shows again.
    const stop = (seen: boolean) => {
      if (done) return;
      done = true;
      bubble.classList.remove("is-on");
      cancelAnimationFrame(raf);
      clearInterval(timer);
      clearTimeout(start);
      observer.disconnect();
      window.removeEventListener("pointerdown", onDown, true);
      if (seen) {
        try {
          localStorage.setItem(STORE, "1");
        } catch {}
      }
    };
    const finish = () => stop(true);

    // Next object that is on the page and not inside the black hole.
    const next = () => {
      for (let i = 1; i <= ORDER.length; i++) {
        const kind = ORDER[(index + i) % ORDER.length];
        const el = document.querySelector<HTMLElement>(`[data-floater="${kind}"]`);
        if (el && !el.classList.contains("is-packed")) {
          index = (index + i) % ORDER.length;
          target = el;
          bubble.textContent = LINES[kind];
          return;
        }
      }
      target = null;
    };

    const follow = () => {
      if (target) {
        const r = target.getBoundingClientRect();
        const onScreen = r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
        bubble.classList.toggle("is-on", onScreen && root.dataset.lit === "yes" && !root.dataset.grab);
        // Above the object, kept inside the window.
        const w = bubble.offsetWidth;
        const x = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + r.width / 2 - w / 2));
        const y = Math.max(12, r.top - bubble.offsetHeight - 14);
        bubble.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
        bubble.style.setProperty("--tail", `${(r.left + r.width / 2 - x).toFixed(0)}px`);
      }
      raf = requestAnimationFrame(follow);
    };

    const begin = () => {
      if (done) return;
      next();
      follow();
      timer = window.setInterval(next, EACH);
    };

    // Picking up any object means the visitor got the idea.
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest("[data-floater]")) finish();
    };
    window.addEventListener("pointerdown", onDown, true);

    const whenLit = () => {
      if (root.dataset.lit === "yes" && !start) start = window.setTimeout(begin, FIRST_DELAY);
      if (root.dataset.grab) finish();
    };
    const observer = new MutationObserver(whenLit);
    observer.observe(root, { attributes: true, attributeFilter: ["data-lit", "data-grab"] });
    whenLit();

    return () => stop(false);
  }, []);

  return <p ref={ref} className="nudge" aria-hidden="true" />;
}
