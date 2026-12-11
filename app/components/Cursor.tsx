"use client";

import { useEffect, useRef } from "react";

// A hand, drawn white and blended with `difference`, so it inverts whatever is
// under it (light over dark, dark over light), like the Tetrix cursor did.
//
//   open   resting, and ready to grab over a floating object
//   point  index finger out, over links and buttons
//   grab   a fist, while pressing or dragging
const POINTABLE = 'a, button, [role="button"], label, summary';
const GRABBABLE = "[data-floater]";

export default function Cursor() {
  const handRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hand = handRef.current;
    if (!hand) return;
    // Touch screens and pens keep their own pointer.
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const html = document.documentElement;
    html.classList.add("has-cursor");

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const target = { ...pos };
    let seen = false;
    let pressed = false;
    let over: "open" | "point" | "grabbable" = "open";
    let tilt = 0;
    let raf = 0;

    const setPose = () => {
      const pose = pressed || html.dataset.grab ? "grab" : over === "point" ? "point" : "open";
      if (hand.dataset.pose !== pose) hand.dataset.pose = pose;
      hand.classList.toggle("is-ready", over === "grabbable" && !pressed);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!seen) {
        pos.x = target.x;
        pos.y = target.y;
        seen = true;
      }
      hand.classList.add("is-visible");
      const el = e.target as Element | null;
      over = el?.closest?.(GRABBABLE) ? "grabbable" : el?.closest?.(POINTABLE) ? "point" : "open";
      setPose();
    };
    const onDown = () => {
      pressed = true;
      setPose();
    };
    const onUp = () => {
      pressed = false;
      setPose();
    };
    const onLeave = () => hand.classList.remove("is-visible");

    const tick = () => {
      const dx = target.x - pos.x;
      pos.x += dx * 0.32;
      pos.y += (target.y - pos.y) * 0.32;
      // The hand leans a little into its movement.
      tilt += (Math.max(-14, Math.min(14, dx * 0.6)) - tilt) * 0.15;
      hand.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    html.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      html.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Every pose is drawn with its hot spot (fingertip or palm) at 0,0.
  return (
    <div ref={handRef} className="cursor" data-pose="open" aria-hidden="true">
      <svg className="hand hand-open" viewBox="-20 -8 40 46" width="40" height="46">
        <path d="M-10 16V2a2.6 2.6 0 0 1 5.2 0v10V-3.5a2.6 2.6 0 0 1 5.2 0V12V-1.5a2.6 2.6 0 0 1 5.2 0V13V3a2.6 2.6 0 0 1 5.2 0v19c0 7-4.6 12-11 12h-4c-4.4 0-7.4-2-9.6-5.4l-6-8.6a2.9 2.9 0 0 1 4.4-3.7Z" />
        <path className="hand-line" d="M-4.8 12V3M0.4 12V1M5.6 13V5" />
      </svg>
      <svg className="hand hand-point" viewBox="-3 -1 40 46" width="40" height="46">
        <path d="M0 18V3a3 3 0 0 1 6 0v12a3 3 0 0 1 5.6 1a3 3 0 0 1 5.6 1.4a3 3 0 0 1 5.4 2V28c0 7-4.6 12-11 12H8c-4.4 0-7.4-2-9.6-5.4l-6-8.6a2.9 2.9 0 0 1 4.4-3.7Z" />
        <path className="hand-line" d="M6 15v5M11.6 16v4.5M17.2 17.4v4" />
      </svg>
      <svg className="hand hand-grab" viewBox="-20 -20 40 40" width="40" height="40">
        <path d="M-12 -4a4 4 0 0 1 4-4h18a5 5 0 0 1 5 5v9c0 7-5 12-12 12h-3c-7 0-12-5-12-12Z" />
        <path className="hand-line" d="M-7 -8v6M-1 -8v6M5 -8v6M-12 1h7" />
      </svg>
    </div>
  );
}
