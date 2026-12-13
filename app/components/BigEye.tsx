"use client";

import { useEffect, useRef } from "react";
import { makePainter } from "../lib/pixelEye";
import { live } from "../lib/eye";

// The eye is drawn in a 480 x 300 box. Its outline is two curves, the upper
// and lower lids, whose highest and lowest points move: that is how it looks
// up and down, blinks, gets drowsy in the dark and is pulled shut.
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const CX = 240;
const CY = 150;
const TOP_OPEN = 20; // upper lid's highest point, wide open
const BOTTOM_OPEN = 280; // lower lid's lowest point
const MEET = 258; // where the lids meet when closed: low, as in a real blink

// As the eye closes, the upper lid's curve takes on the lower lid's exact
// shape: fully closed, the two curves coincide and the eye is a single line.
// `shut` is 0 open … 1 closed.
const lidControl = (t: number, b: number, shut: number) =>
  mix(Math.min(t + 25, CY), Math.max(b - 25, CY), shut);
const upperLid = (t: number, b = BOTTOM_OPEN, shut = 0) => {
  const c = lidControl(t, b, shut);
  return `M20 150C95 ${c} 170 ${t} 240 ${t}C310 ${t} 385 ${c} 460 150`;
};
const outline = (t: number, b: number, shut = 0) => {
  const c = lidControl(t, b, shut);
  const d = Math.max(b - 25, CY);
  return `M20 150C95 ${c} 170 ${t} 240 ${t}C310 ${t} 385 ${c} 460 150C385 ${d} 310 ${b} 240 ${b}C170 ${b} 95 ${d} 20 150Z`;
};
// The crease above the lid: shorter, higher, and moving only half as much.
const crease = (t: number) => {
  const y = t - 15;
  return `M78 112C132 ${y + 22} 186 ${y} 240 ${y}C294 ${y} 348 ${y + 22} 402 112`;
};

// Pupil sizes: wide in the dark, narrow in the light, a little wider while
// the sky spins after a link is clicked.
const PUPIL_DARK = 76;
const PUPIL_LIGHT = 56;

// How far the pupil can travel inside the eye, as an ellipse.
const REACH_X = 108;
const REACH_Y = 52;

const BLINK_CLOSE = 0.075; // seconds: lids close fast…
const BLINK_OPEN = 0.17; // …and open slower
const SHUT_AT = 0.7; // pull past this share of the way and the eye stays shut

export default function BigEye() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const shapeRef = useRef<SVGPathElement>(null);
  const clipRef = useRef<SVGPathElement>(null);
  const lashRef = useRef<SVGPathElement>(null);
  const creaseRef = useRef<SVGPathElement>(null);
  const shadowRef = useRef<SVGRectElement>(null);
  const lookRef = useRef<SVGGElement>(null);
  const pupilRef = useRef<SVGEllipseElement>(null);
  const glintRef = useRef<SVGCircleElement>(null);
  const pxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const svg = wrap?.querySelector("svg");
    const shape = shapeRef.current;
    const clip = clipRef.current;
    const lash = lashRef.current;
    const creaseEl = creaseRef.current;
    const shadow = shadowRef.current;
    const look = lookRef.current;
    const pupil = pupilRef.current;
    const glint = glintRef.current;
    const pxCanvas = pxRef.current;
    if (!wrap || !svg || !shape || !clip || !lash || !creaseEl || !shadow || !look || !pupil || !glint || !pxCanvas) return;

    const root = document.documentElement;
    const painter = makePainter(pxCanvas, root);
    const pointer = { x: 0, y: 0, seen: false, movedAt: performance.now() };
    const gaze = { x: 0, y: 0 }; // where the eye points, -1…1
    const aim = { x: 0, y: 0 }; // where it is heading
    let saccade = 0; // seconds left in a quick jump
    // Pong, started by the controller: you are the left paddle (it follows
    // your pointer up and down), the eye plays the right. First to 3 wins.
    const WIN = 3;
    const PADDLE = 30; // half a paddle's height, viewBox units
    let pong = { on: false, x: 0, y: 0, vx: 0, vy: 0, l: 0, r: 0, me: 0, eye: 0, serveAt: 0, movedAt: 0, at: 0 };
    const endGame = (mood: "" | "happy" | "dizzy", ms = 0) => {
      pong.on = false;
      live.mood.kind = mood;
      live.mood.until = performance.now() + ms;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pong.on) endGame("");
    };
    let micro = { x: 0, y: 0, next: 1 }; // tiny fixational movements
    let wander = { x: 0, y: 0, next: 0 };
    let glance = { i: -1, next: 0 }; // idle glances at the floating objects
    let pupilR = root.dataset.lit === "yes" ? PUPIL_LIGHT : PUPIL_DARK;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let nextBlink = 16 + Math.random() * 16;
    let blinkT = -1; // time into the current blink, -1 when not blinking
    let settle = root.dataset.lit === "yes" ? 1 : 0; // eases the lids from the wake-up squint to open
    let drowsy = 0; // lids droop when nobody has moved for a long while
    let squint = 0; // eased flashlight squint
    let state = "";

    // Pulling the lid down: drag from anywhere on the eye.
    const drag = { on: false, id: -1, startY: 0 };
    let pull = 0; // 0 open … 1 shut
    let shut = false; // pulled shut: stays closed until the lights come back

    const startBlink = () => {
      if (blinkT >= 0 || shut || drag.on) return;
      blinkT = 0;
    };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.seen = true;
      pointer.movedAt = performance.now();
      if (drag.on && e.pointerId === drag.id) {
        const box = wrap.getBoundingClientRect();
        pull = Math.min(1, Math.max(0, (e.clientY - drag.startY) / (box.height * 0.55)));
      }
    };
    const onLeave = () => {
      pointer.seen = false;
    };
    // Pressing on the eye starts a pull. Clicks never make it blink.
    const onDown = (e: PointerEvent) => {
      pointer.movedAt = performance.now();
      if (pong.on) return; // mid-game, pressing on the eye is just playing
      const el = e.target instanceof Element ? e.target : null;
      if (!el?.closest(".big-eye") || shut || root.dataset.lit !== "yes") return;
      e.preventDefault();
      drag.on = true;
      drag.id = e.pointerId;
      drag.startY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      drag.on = false;
      if (pull >= SHUT_AT) {
        shut = true;
        root.dataset.lit = "no"; // the lights go out until the flashlight is found again
      }
    };

    const observer = new MutationObserver(() => {
      if (root.dataset.lit === "yes") shut = false;
      else settle = 0;
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-lit"] });

    // Waking up, by seconds since it was found: how open the eye is. It
    // stirs, the heavy lids drop again, it opens halfway, sags, then comes
    // round as the room lights rise (they start at about 0.9s).
    const WAKE: [number, number][] = [
      [0, 0],
      [0.25, 0.28],
      [0.45, 0.06],
      [0.9, 0.46],
      [1.2, 0.36],
      [1.8, 0.66],
      [2.6, 0.8],
    ];
    const wakeOpen = (s: number) => {
      for (let i = 1; i < WAKE.length; i++) {
        const [t1, v1] = WAKE[i];
        const [t0, v0] = WAKE[i - 1];
        if (s <= t1) return mix(v0, v1, (s - t0) / (t1 - t0));
      }
      return WAKE[WAKE.length - 1][1];
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const box = wrap.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const lit = root.dataset.lit === "yes";
      const still = root.dataset.motion === "paused";
      const waking = !lit && live.wakeAt > 0;
      const asleep = !lit && !waking;
      const mood = live.mood.until > now ? live.mood.kind : "";
      const idle = (now - pointer.movedAt) / 1000;

      live.x = cx;
      live.y = cy;
      live.radius = box.width * 0.22;
      live.ready = box.bottom > 0 && box.top < window.innerHeight;

      // ---- What to look at ----
      const toward = (px: number, py: number) => {
        const dx = px - cx;
        const dy = py - cy;
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / (Math.max(window.innerWidth, window.innerHeight) * 0.42));
        return { x: (dx / d) * reach, y: (dy / d) * reach };
      };
      let want: { x: number; y: number };
      const glare = lit && live.flash.on;
      if (glare) {
        // Looks away from the beam.
        const f = toward(live.flash.x, live.flash.y);
        want = { x: -f.x * 0.9, y: -f.y * 0.6 + 0.25 };
      } else if (waking) {
        // Groggy: it looks toward whoever found it, slowly.
        want = pointer.seen ? toward(pointer.x, pointer.y) : { x: 0, y: 0.2 };
      } else if (mood === "game") {
        want = { x: 0, y: 0 }; // the ball is moved directly, below
      } else if (mood === "dizzy") {
        const a = t * 13;
        want = { x: Math.cos(a) * 0.55, y: Math.sin(a) * 0.55 };
      } else if (live.attend.until > now) {
        want = toward(live.attend.x, live.attend.y);
      } else if (idle > 2.5 && live.objects.length) {
        // Nobody is moving: it looks around at the things floating by.
        glance.next -= dt;
        if (glance.next <= 0) {
          glance = { i: Math.random() < 0.25 ? -1 : Math.floor(Math.random() * live.objects.length), next: 1.2 + Math.random() * 2.2 };
        }
        const o = live.objects[glance.i];
        want = o ? toward(o.x, o.y) : pointer.seen ? toward(pointer.x, pointer.y) : { x: 0, y: 0 };
      } else if (pointer.seen) {
        want = toward(pointer.x, pointer.y);
      } else {
        wander.next -= dt;
        if (wander.next <= 0) {
          const a = Math.random() * Math.PI * 2;
          const m = Math.random() * 0.8;
          wander = { x: Math.cos(a) * m, y: Math.sin(a) * m, next: 1.2 + Math.random() * 2.4 };
        }
        want = wander;
      }

      // Real eyes jump to a new target (a saccade), then hold with tiny drifts.
      if (Math.hypot(want.x - aim.x, want.y - aim.y) > 0.14) saccade = 0.07;
      aim.x = want.x;
      aim.y = want.y;
      micro.next -= dt;
      if (micro.next <= 0 && !still) {
        const jitter = mood === "wide" ? 3 : mood === "spicy" ? 5 : 1;
        micro = { x: (Math.random() - 0.5) * 0.05 * jitter, y: (Math.random() - 0.5) * 0.04 * jitter, next: (0.6 + Math.random() * 1.6) / jitter };
      }
      const speed = mood === "dizzy" ? 16 : saccade > 0 ? 34 : 7;
      saccade -= dt;
      const k = Math.min(1, dt * speed);
      gaze.x += (aim.x + micro.x - gaze.x) * k;
      gaze.y += (aim.y + micro.y - gaze.y) * k;
      let len = Math.hypot(gaze.x, gaze.y);
      let gx = len > 1 ? gaze.x / len : gaze.x;
      let gy = len > 1 ? gaze.y / len : gaze.y;

      // Pong: the pupil is the ball. You play the left paddle with the
      // pointer; the eye plays the right, quick but beatable.
      if (mood === "game") {
        const serve = (dir: number) => {
          pong.x = 0;
          pong.y = 0;
          pong.vx = 230 * dir;
          pong.vy = (Math.random() - 0.5) * 220;
          pong.serveAt = now + 700;
        };
        if (!pong.on) {
          pong = { on: true, x: 0, y: 0, vx: 0, vy: 0, l: 0, r: 0, me: 0, eye: 0, serveAt: 0, movedAt: now, at: now };
          serve(-1);
          pong.serveAt = now + 1400; // a moment to find the paddle
        }
        const scale = box.height / 300; // screen px per viewBox unit
        if (pointer.seen) pong.l += (Math.max(-74, Math.min(74, (pointer.y - cy) / scale)) - pong.l) * Math.min(1, dt * 22);
        if (now - pointer.movedAt < 200) pong.movedAt = now;
        // The eye's paddle chases the ball, but only so fast.
        const step = 230 * dt;
        pong.r += Math.max(-step, Math.min(step, (pong.vx > 0 ? pong.y : 0) - pong.r));
        if (now >= pong.serveAt) {
          pong.x += pong.vx * dt;
          pong.y += pong.vy * dt;
          if (Math.abs(pong.y) > 74) { pong.y = Math.sign(pong.y) * 74; pong.vy = -pong.vy; }
          const side = pong.x <= -104 ? -1 : pong.x >= 104 ? 1 : 0;
          if (side) {
            const paddle = side < 0 ? pong.l : pong.r;
            if (Math.abs(pong.y - paddle) <= PADDLE + 6) {
              // Returned: faster each time, angled by where it hit the paddle.
              pong.x = side * 104;
              pong.vx = -Math.sign(pong.vx) * Math.min(620, Math.abs(pong.vx) * 1.08);
              pong.vy = (pong.y - paddle) * 7 + (Math.random() - 0.5) * 40;
            } else {
              if (side < 0) pong.eye++;
              else pong.me++;
              serve(side < 0 ? -1 : 1);
            }
          }
        }
        if (pong.me >= WIN) endGame("dizzy", 1800); // you won: it reels
        else if (pong.eye >= WIN) endGame("happy", 1800); // it won: smug
        // Walked away, or scrolled the eye off screen (after the scroll up to it).
        else if (now - pong.movedAt > 12000 || (!live.ready && now - pong.at > 2000)) endGame("");
        if (pong.on) {
          gaze.x = gx = pong.x / REACH_X;
          gaze.y = gy = pong.y / REACH_Y;
          len = Math.hypot(gx, gy);
        }
      } else pong.on = false;

      // ---- The pupil ----
      look.setAttribute("transform", `translate(${(gx * REACH_X).toFixed(2)} ${(gy * REACH_Y).toFixed(2)})`);
      let wantR = PUPIL_LIGHT;
      if (asleep) wantR = PUPIL_DARK;
      else if (glare) wantR = 24; // a flashlight in the eye: a pinpoint
      else if (waking) wantR = mix(PUPIL_DARK, PUPIL_LIGHT, Math.min(1, (now - live.wakeAt) / 2600));
      else if (mood === "wide") wantR = 74;
      else if (mood === "listen" || mood === "pulled") wantR = 64;
      else if (mood === "spicy") wantR = 38; // watering, pinched
      else if (mood === "game") wantR = 18; // a Pong ball
      pupilR += (wantR - pupilR) * Math.min(1, dt * (glare || mood === "game" ? 8 : 2.2));
      // A living pupil never sits perfectly still.
      const r = pupilR + Math.sin(t * 0.9) * 0.9 + Math.sin(t * 2.3) * 0.4;
      // Turned to the side, the round pupil is seen at an angle: it narrows.
      pupil.setAttribute("rx", (r * (1 - 0.2 * Math.abs(gx))).toFixed(2));
      pupil.setAttribute("ry", (r * (1 - 0.12 * Math.abs(gy))).toFixed(2));
      // The reflection belongs to the light, not the pupil: it lags behind its movement.
      glint.setAttribute("cx", (CX + r * 0.34 - gx * 10).toFixed(2));
      glint.setAttribute("cy", (CY - r * 0.38 - gy * 6).toFixed(2));

      // ---- The lids ----
      if (!drag.on) pull += ((shut ? 1 : 0) - pull) * Math.min(1, dt * (shut ? 10 : 7));
      settle += ((lit ? 1 : 0) - settle) * Math.min(1, dt * 1.8);
      squint += ((glare ? 1 : 0) - squint) * Math.min(1, dt * 6);
      drowsy += ((lit && idle > 25 && !still ? 0.5 : 0) - drowsy) * Math.min(1, dt * (idle > 25 ? 0.25 : 4));

      let blink = 0;
      if (blinkT >= 0) {
        blinkT += dt;
        blink = blinkT < BLINK_CLOSE ? blinkT / BLINK_CLOSE : 1 - (blinkT - BLINK_CLOSE) / BLINK_OPEN;
        blink = Math.max(0, Math.min(1, blink));
        if (blinkT >= BLINK_CLOSE + BLINK_OPEN) blinkT = -1;
      } else if (lit) {
        // Red hot: it blinks fast, watering.
        nextBlink -= dt * (mood === "spicy" ? 14 : 1);
        if (nextBlink <= 0 && !still) {
          startBlink();
          nextBlink = 24 + Math.random() * 20; // rare: every 24–44s
        }
      }

      // Asleep: shut, breathing slowly. Waking: the startled sequence. Then
      // the squint from waking relaxes as the room lights settle.
      let closed = 0;
      if (asleep) closed = 1; // fully shut: only the lid line shows (breathing is the scale below)
      else if (waking) closed = 1 - wakeOpen((now - live.wakeAt) / 1000);
      else closed = (1 - settle) * 0.45;
      closed = Math.max(closed, blink, pull, drowsy, squint * 0.95); // a flashlight in its face: screwed shut
      if (mood === "flinch") closed = Math.max(closed, 0.9);

      // Moods reshape the lids: wide lifts the upper lid, happy raises the lower one.
      let topAdd = 0;
      let bottomAdd = 0;
      if (mood === "wide") topAdd = -14;
      if (mood === "happy") {
        topAdd = 12;
        bottomAdd = -46;
      }
      if (mood === "listen" || mood === "game") topAdd = -8;
      if (mood === "spicy") {
        topAdd = 16;
        bottomAdd = -22;
      }
      // The upper lid follows the gaze: lower when looking down, higher looking up.
      const follow = gy > 0 ? gy * 26 : gy * 10;
      // The lower lid rises a little; the upper lid comes all the way down onto it.
      const bottom = mix(BOTTOM_OPEN + Math.max(0, gy) * 4 + bottomAdd, MEET, closed);
      const top = mix(TOP_OPEN + follow + topAdd, bottom, closed);
      const d = outline(top, bottom, closed);
      const lashD = upperLid(top, bottom, closed);
      const creaseD = crease(mix(TOP_OPEN + follow * 0.6 + topAdd * 0.6, MEET - 40, closed * 0.5));
      // Shut, only the lid line remains: the crease fades away.
      const creaseOpacity = Math.max(0, 1 - closed * 1.4);
      shape.setAttribute("d", d);
      clip.setAttribute("d", d);
      lash.setAttribute("d", lashD);
      creaseEl.setAttribute("d", creaseD);
      creaseEl.style.opacity = String(creaseOpacity);
      shadow.setAttribute("y", top.toFixed(2));

      painter.paint({
        outline: d,
        lash: lashD,
        crease: creaseD,
        creaseOpacity,
        top,
        lookX: mood === "game" && pong.on ? pong.x : gx * REACH_X,
        lookY: mood === "game" && pong.on ? pong.y : gy * REACH_Y,
        pupilRx: r * (1 - 0.2 * Math.abs(gx)),
        pupilRy: r * (1 - 0.12 * Math.abs(gy)),
        pupilCx: CX,
        pupilCy: CY,
        glintCx: CX + r * 0.34 - gx * 10,
        glintCy: CY - r * 0.38 - gy * 6,
        pong: pong.on ? { l: pong.l, r: pong.r, me: pong.me, eye: pong.eye, of: WIN } : null,
        dt,
      });

      // Breathing: the whole eye swells very slightly.
      if (!still) {
        const breathe = `scale(${(1 + Math.sin(t * 1.25) * 0.006).toFixed(4)})`;
        svg.style.transform = breathe;
        pxCanvas.style.transform = breathe;
      }

      // Say what it is doing, for styling and for the verification scripts.
      const next = asleep ? "asleep" : waking ? "waking" : mood === "flinch" ? "flinch" : glare ? "glare" : mood || (live.attend.until > now ? "watching" : drowsy > 0.3 ? "drowsy" : "awake");
      if (next !== state) {
        state = next;
        root.dataset.eye = state;
      }

      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    root.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      painter.dispose();
      live.ready = false;
      delete root.dataset.eye;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const open = outline(TOP_OPEN, BOTTOM_OPEN);
  return (
    <div ref={wrapRef} className="big-eye" data-testid="big-eye" aria-hidden="true">
      <svg viewBox="0 0 480 300">
        <defs>
          {/* The white is a sphere: brighter in the middle, shaded toward the corners. */}
          <radialGradient id="big-eye-ball" cx={CX} cy={CY + 6} r="236" gradientUnits="userSpaceOnUse" gradientTransform={`translate(0 ${CY}) scale(1 0.62) translate(0 ${-CY})`}>
            <stop offset="0" style={{ stopColor: "var(--eye-white)" }} />
            <stop offset="0.55" style={{ stopColor: "var(--eye-white)" }} />
            <stop offset="1" style={{ stopColor: "var(--eye-shade)" }} />
          </radialGradient>
          {/* The upper lid casts a soft shadow onto the eye. */}
          <linearGradient id="big-eye-lid-shadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.32" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </linearGradient>
          <clipPath id="big-eye-clip">
            <path ref={clipRef} d={open} />
          </clipPath>
        </defs>

        <path ref={creaseRef} className="big-eye-crease" d={crease(TOP_OPEN)} />
        <path ref={shapeRef} className="big-eye-white" d={open} fill="url(#big-eye-ball)" />
        <g clipPath="url(#big-eye-clip)">
          <g ref={lookRef}>
            <ellipse ref={pupilRef} className="big-eye-pupil" cx={CX} cy={CY} rx={PUPIL_LIGHT} ry={PUPIL_LIGHT} />
            <circle ref={glintRef} className="big-eye-glint" cx={CX + 19} cy={CY - 21} r="8.5" />
          </g>
          <rect ref={shadowRef} x="0" y={TOP_OPEN} width="480" height="58" fill="url(#big-eye-lid-shadow)" />
        </g>
        <path ref={lashRef} className="big-eye-lash" d={upperLid(TOP_OPEN)} />
      </svg>
      {/* What you see: the same eye repainted as pixel art each frame. */}
      <canvas ref={pxRef} className="big-eye-px" />
      <p className="pong-hint">Move up and down to play · first to 3 · Esc to stop</p>
    </div>
  );
}
