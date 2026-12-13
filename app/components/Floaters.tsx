"use client";

import { useEffect, useRef } from "react";
import { play } from "../lib/sound";
import { live, type Mood } from "../lib/eye";

// Pixel objects drifting through the space behind the whole page. Every one
// can be dragged and thrown; a click does something particular to each, and
// the big eye reacts. Drop one on the black hole (bottom left) to collect it;
// tap the hole and what you have collected floats back out beside it.
type Kind = "flashlight" | "plane" | "ball" | "cat" | "hole" | "chilli" | "duck" | "coffee" | "satellite" | "controller";
type Where = "world" | "bag" | "out" | "falling";

// at: [share of the page width, screens down from the top of `in`]
// (the hero when `in` is left out).
type Spec = { kind: Kind; size: number; at: [number, number]; in?: string; label: string };

// Sprites are 32 px drawings (the cat 40 px) shown at a whole multiple.
const OBJ = 64;
const CAT = 120;

// Where each sits in /sprites/objects-*.png (cells of 32).
const CELL: Partial<Record<Kind, number>> = { flashlight: 0, plane: 1, ball: 2, chilli: 5, duck: 6, coffee: 7, satellite: 8, controller: 10 };
const DUCK_SQUEAK = 9;

// Starting spots: x as a fraction of the width, y in screen heights down the
// page (0–1 is the first screen), so some wait further down.
const SPECS: Spec[] = [
  // The opening screen: these two greet you.
  { kind: "flashlight", size: OBJ, at: [0.14, 0.24], label: "A flashlight" },
  { kind: "satellite", size: OBJ, at: [0.26, 0.4], label: "A satellite" },
  // The rest wait one per section, all the way down the page.
  { kind: "controller", size: OBJ, at: [0.44, 0.18], in: "about", label: "A game controller" },
  { kind: "duck", size: OBJ, at: [0.9, 0.35], in: "currently", label: "A rubber duck" },
  { kind: "plane", size: OBJ, at: [0.82, 0.12], in: "work", label: "A paper plane" },
  { kind: "coffee", size: OBJ, at: [0.4, 0.3], in: "experience", label: "A mug of coffee" },
  { kind: "ball", size: OBJ, at: [0.88, 0.25], in: "wins", label: "A beach ball" },
  { kind: "cat", size: CAT, at: [0.86, 0.3], in: "life", label: "A cat in a space helmet" },
  { kind: "chilli", size: OBJ, at: [0.7, 0.15], in: "contact", label: "A chilli" },
];

type Body = Spec & {
  el: HTMLDivElement;
  x: number; // centre, layer px
  y: number;
  vx: number;
  vy: number;
  a: number; // rotation, radians
  va: number;
  wander: number; // drifting direction
  drag: boolean;
  until: number; // end of the current special action (performance.now ms)
  on: boolean; // flashlight switched on; chilli in hand
  squish: number; // 0…1 squash after a click
  thrownAt: number; // when it was last let go after a drag
  where: Where;
  slot: number; // its place in the fan beside the open bag
};

const DRIFT = 13; // px/s
const MARGIN = 40;
const LENS = 23; // the flashlight's lens, px from its centre
const STORE = "backpack";

function setMood(kind: Mood, ms: number) {
  live.mood.kind = kind;
  live.mood.until = performance.now() + ms;
}

export default function Floaters() {
  const layerRef = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const bag = bagRef.current;
    if (!layer || !bag) return;
    const root = document.documentElement;

    let saved: string[] = [];
    try {
      saved = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    } catch {}

    const bodies: Body[] = SPECS.map((s) => {
      const el = layer.querySelector<HTMLDivElement>(`[data-floater="${s.kind}"]`)!;
      return {
        ...s, el, x: 0, y: 0, vx: 0, vy: 0, a: (Math.random() - 0.5) * 0.4, va: (Math.random() - 0.5) * 0.2,
        wander: Math.random() * Math.PI * 2, drag: false, until: 0, on: false, squish: 0, thrownAt: 0,
        where: saved.includes(s.kind) ? "bag" : "world", slot: 0,
      };
    });

    let W = layer.clientWidth;
    let H = layer.clientHeight;
    const place = () => {
      W = layer.clientWidth;
      H = layer.clientHeight;
      const screen = window.innerHeight;
      const top = layer.getBoundingClientRect().top;
      for (const b of bodies) {
        const anchor = b.in ? document.getElementById(b.in) : null;
        const from = anchor ? anchor.getBoundingClientRect().top - top : 0;
        b.x = b.at[0] * W;
        b.y = Math.min(H - 60, from + b.at[1] * screen);
        if (b.kind === "satellite") b.wander = Math.PI * 0.85;
      }
    };
    place();

    // ---- The backpack ----
    let open = false;
    const inBag = () => bodies.filter((b) => b.where !== "world");
    const sync = () => {
      const n = inBag().length;
      bag.setAttribute("aria-label", n ? `Black hole, ${n} ${n === 1 ? "thing" : "things"} inside` : "Black hole, empty");
      bag.setAttribute("aria-expanded", String(open));
      bag.classList.toggle("is-open", open);
      for (const b of bodies) b.el.classList.toggle("is-packed", b.where === "bag");
      try {
        localStorage.setItem(STORE, JSON.stringify(inBag().map((b) => b.kind)));
      } catch {}
    };
    // Things spill out in a loose fan up and to the right of the bag.
    const fan = () => {
      const out = bodies.filter((b) => b.where === "out");
      out.forEach((b, k) => (b.slot = k));
      return out.length;
    };
    const fanSpot = (b: Body, n: number) => {
      const br = bag.getBoundingClientRect();
      const cx = br.left + br.width / 2;
      const cy = br.top + br.height / 2;
      const a = ((n > 1 ? -100 + (b.slot / (n - 1)) * 92 : -55) * Math.PI) / 180;
      const rad = 118 + (b.slot % 2) * 70 + Math.max(0, b.size - OBJ) * 0.4;
      return { x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
    };
    const toggleBag = () => {
      open = !open;
      const r = layer.getBoundingClientRect();
      const br = bag.getBoundingClientRect();
      if (open && bodies.some((b) => b.where === "bag")) play("release", { volume: 0.8 });
      for (const b of bodies) {
        if (open && b.where === "bag") {
          // Out of the mouth of the bag.
          b.where = "out";
          b.x = br.left + br.width / 2 - r.left;
          b.y = br.top - r.top;
          b.vx = (Math.random() - 0.3) * 200;
          b.vy = -260 - Math.random() * 120;
          b.squish = 1;
        } else if (!open && b.where === "out") {
          b.where = "bag";
        }
      }
      fan();
      sync();
    };
    const overBag = (cx: number, cy: number) => {
      const br = bag.getBoundingClientRect();
      return cx > br.left - 28 && cx < br.right + 28 && cy > br.top - 28 && cy < br.bottom + 28;
    };
    bag.addEventListener("click", toggleBag);

    // Pointer, in layer coordinates (and on screen, for the bag).
    const ptr = { x: -999, y: -999, cx: -999, cy: -999, vx: 0, vy: 0, t: 0, inside: false };
    let held: Body | null = null;
    let grab = { dx: 0, dy: 0, sx: 0, sy: 0, moved: 0, id: -1 };

    const toLocal = (e: PointerEvent) => {
      const r = layer.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-floater]");
      if (!el) return;
      const b = bodies.find((q) => q.el === el);
      if (!b || b.where === "bag") return;
      e.preventDefault();
      const p = toLocal(e);
      held = b;
      b.drag = true;
      grab = { dx: b.x - p.x, dy: b.y - p.y, sx: p.x, sy: p.y, moved: 0, id: e.pointerId };
      root.dataset.grab = b.kind;
      b.el.classList.add("is-held");
    };
    const onMove = (e: PointerEvent) => {
      const p = toLocal(e);
      const now = performance.now();
      const dt = Math.max(1, now - ptr.t) / 1000;
      if (ptr.t) {
        ptr.vx = ptr.vx * 0.6 + ((p.x - ptr.x) / dt) * 0.4;
        ptr.vy = ptr.vy * 0.6 + ((p.y - ptr.y) / dt) * 0.4;
      }
      ptr.x = p.x;
      ptr.y = p.y;
      ptr.cx = e.clientX;
      ptr.cy = e.clientY;
      ptr.t = now;
      ptr.inside = true;
      if (held && e.pointerId === grab.id) {
        grab.moved = Math.max(grab.moved, Math.hypot(p.x - grab.sx, p.y - grab.sy));
        bag.classList.toggle("is-hot", grab.moved >= 6 && overBag(e.clientX, e.clientY));
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== grab.id) return;
      const b = held;
      held = null;
      b.drag = false;
      b.el.classList.remove("is-held");
      delete root.dataset.grab;
      bag.classList.remove("is-hot");
      if (grab.moved < 6) {
        act(b);
      } else if (overBag(e.clientX, e.clientY)) {
        // Collected: it spirals into the black hole.
        b.where = open ? "out" : "falling";
        b.until = performance.now() + 520;
        if (b.kind === "flashlight") setFlash(false);
        else if (b.kind === "chilli") armChilli(false);
        bag.classList.remove("is-gulp");
        void bag.offsetWidth;
        bag.classList.add("is-gulp");
        play("swallow", { rate: 0.95 + Math.random() * 0.1 });
        setMood("happy", 900);
        fan();
        sync();
      } else {
        // Thrown: it is free again, wherever it came from.
        if (b.where === "out") {
          b.where = "world";
          fan();
          sync();
        }
        b.thrownAt = performance.now();
        const cap = 1400;
        const s = Math.hypot(ptr.vx, ptr.vy);
        const k = s > cap ? cap / s : 1;
        b.vx = ptr.vx * k;
        b.vy = ptr.vy * k;
        b.va += (Math.random() - 0.5) * 4;
      }
    };

    // The chilli in hand: the next tap on the eye makes it red hot.
    const chilli = bodies.find((b) => b.kind === "chilli")!;
    const armChilli = (on: boolean) => {
      chilli.on = on;
      chilli.el.classList.toggle("is-on", on);
      if (on) root.dataset.spice = "on";
      else delete root.dataset.spice;
    };
    const feed = () => {
      armChilli(false);
      play("chilli");
      setMood("spicy", 6500);
    };
    // Anywhere on the eye counts, even where the heading lies over it.
    const onEye = (x: number, y: number) =>
      live.ready && Math.hypot((x - live.x) / (live.radius * 2.05), (y - live.y) / (live.radius * 1.2)) < 1;
    const onEyeDown = (e: PointerEvent) => {
      if (!chilli.on || !onEye(e.clientX, e.clientY)) return;
      if ((e.target as Element | null)?.closest?.("[data-floater], a, button")) return;
      e.stopPropagation();
      e.preventDefault();
      feed();
    };
    window.addEventListener("pointerdown", onEyeDown, true);

    function setFlash(on: boolean) {
      const flash = bodies[0];
      flash.on = on;
      flash.el.classList.toggle("is-on", on);
      root.dataset.theme = on ? "light" : "dark";
    }

    // What a click does, object by object.
    function act(b: Body) {
      const now = performance.now();
      b.squish = 1;
      switch (b.kind) {
        case "flashlight":
          // The light switch: on, it shines at the eye, which screws itself
          // shut, and the page turns light. Off, back to the night.
          setFlash(!b.on);
          play("click", { rate: b.on ? 1.08 : 0.9 });
          break;
        case "ball":
          // A bat: it bounces off and spins; the eye's gaze can't keep up.
          b.va = (b.va >= 0 ? 1 : -1) * 14;
          b.vx += (Math.random() - 0.5) * 500;
          b.vy -= 380;
          b.until = now + 1700;
          setMood("dizzy", 1700);
          break;
        case "plane": {
          b.until = now + 3400;
          const ang = Math.atan2(b.vy, b.vx) || -0.3;
          b.vx = Math.cos(ang) * 560;
          b.vy = Math.sin(ang) * 560;
          play("plane", { volume: 0.8 });
          break;
        }
        case "coffee":
          b.until = now + 2400;
          b.vy -= 90;
          play("coffee", { volume: 0.7, gap: 2500 });
          setMood("wide", 5000);
          break;
        case "duck":
          b.until = now + 260;
          b.vy -= 120;
          b.va += (Math.random() - 0.5) * 6;
          play("duck", { rate: 0.92 + Math.random() * 0.18, echo: true });
          setMood("happy", 1900);
          break;
        case "cat":
          // Booped: a startled kick away.
          b.until = now + 900;
          b.vx += (b.x < ptr.x ? -1 : 1) * 420;
          b.vy -= 160;
          play("cat", { rate: 0.95 + Math.random() * 0.15, gap: 500 });
          setMood("wide", 900);
          break;
        case "hole":
          // Everything nearby is drawn in, round and round.
          b.until = now + 2600;
          setMood("pulled", 2600);
          break;
        case "chilli":
          armChilli(!b.on);
          if (b.on) {
            b.until = now + 9000;
            play("chilli", { volume: 0.35, rate: 1.4 });
          }
          break;
        case "controller":
          // A game of Pong with the eye; tap it again to stop.
          b.until = now + 600;
          b.va += (Math.random() - 0.5) * 4;
          if (live.mood.kind === "game" && live.mood.until > now) setMood("", 0);
          else {
            setMood("game", 10 * 60 * 1000); // the eye ends it: a win, or you walk away
            // The game is played in the eye: bring it into view.
            const eye = document.querySelector(".big-eye")?.getBoundingClientRect();
            if (eye && (eye.top < -eye.height * 0.25 || eye.bottom > window.innerHeight + eye.height * 0.25)) {
              window.scrollTo({ top: Math.max(0, window.scrollY + eye.top + eye.height / 2 - window.innerHeight * 0.42), behavior: "smooth" });
            }
          }
          break;
        case "satellite":
          b.until = now + 2200;
          play("ping");
          setMood("listen", 2200);
          break;
      }
      b.el.classList.toggle("is-on", b.on);
      if (b.until > now) {
        b.el.classList.add("is-acting");
        window.setTimeout(() => b.el.classList.remove("is-acting"), b.until - now);
      }
    }

    // The flashlight switches off when the dark returns or the lights come up.
    const observer = new MutationObserver(() => {
      if (bodies[0].on) setFlash(false);
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-lit"] });

    // The words on the page: objects drift round them, so the text stays
    // readable (they can still be dragged over it).
    const page = layer.parentElement!;
    const TEXT = ".nav, .display, .hero-right, .controls, h2, p, .email, .socials, .actions, a.btn, .footer";
    let keepOut: DOMRect[] = [];
    let keepOutAt = 0;
    const readKeepOut = () => {
      keepOut = Array.from(page.querySelectorAll(TEXT))
        .filter((el) => !el.closest(".floaters"))
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.height > 0);
    };

    sync();

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = layer.getBoundingClientRect();
      if (Math.abs(r.width - W) > 1) place();
      H = layer.clientHeight;
      const viewTop = -r.top; // the part of the page on screen, in layer coordinates
      const viewBottom = viewTop + window.innerHeight;
      const still = root.dataset.motion === "paused";
      // The eye, in layer coordinates.
      const ex = live.x - r.left;
      const ey = live.y - r.top;
      const eyeRx = live.radius * 2.15;
      const eyeRy = live.radius * 1.35;
      const hole = bodies.find((b) => b.kind === "hole" && b.until > now && b.where !== "bag");
      const nOut = bodies.filter((b) => b.where === "out").length;
      if (now - keepOutAt > 500) {
        readKeepOut();
        keepOutAt = now;
      }
      if (chilli.on && chilli.until < now) armChilli(false);


      for (const b of bodies) {
        if (b.where === "bag") continue;
        if (b.where === "falling") {
          // Round and down the drain: closer, faster, smaller.
          const br = bag.getBoundingClientRect();
          const cx = br.left + br.width / 2 - r.left;
          const cy = br.top + br.height / 2 - r.top;
          const left = Math.max(0, (b.until - now) / 520);
          const ang = Math.atan2(b.y - cy, b.x - cx) + dt * 9;
          const d = Math.hypot(b.x - cx, b.y - cy) * (1 - Math.min(1, dt * 7));
          b.x = cx + Math.cos(ang) * d;
          b.y = cy + Math.sin(ang) * d;
          b.a += dt * 14;
          const s = Math.max(0.05, left);
          b.el.style.transform = `translate(${(b.x - b.size / 2).toFixed(1)}px, ${(b.y - b.size / 2).toFixed(1)}px) rotate(${b.a.toFixed(3)}rad) scale(${s.toFixed(3)})`;
          if (left <= 0) {
            b.where = "bag";
            sync();
          }
          continue;
        }
        if (b.drag) {
          const tx = ptr.x + grab.dx;
          const ty = ptr.y + grab.dy;
          b.vx = (tx - b.x) / Math.max(dt, 0.001);
          b.vy = (ty - b.y) / Math.max(dt, 0.001);
          b.x = tx;
          b.y = ty;
          b.va *= 0.9;
        } else if (b.where === "out") {
          // Waiting beside the open bag: a soft spring to its spot, a little bob.
          const s = fanSpot(b, nOut);
          const tx = s.x - r.left;
          const ty = s.y - r.top + Math.sin(now / 900 + b.slot) * 5;
          b.vx += ((tx - b.x) * 26 - b.vx * 7) * dt;
          b.vy += ((ty - b.y) * 26 - b.vy * 7) * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.va += (Math.sin(now / 1300 + b.slot) * 0.15 - b.a) * dt * 2 - b.va * dt * 2;
          b.a += b.va * dt;
        } else {
          const speed = Math.hypot(b.vx, b.vy);
          const acting = b.until > now;

          if (b.kind === "plane" && acting) {
            // A looping flight: keep speed, keep turning, wrap at the sides.
            const turn = 2.2 * dt;
            const c = Math.cos(turn);
            const s = Math.sin(turn);
            const vx = b.vx * c - b.vy * s;
            b.vy = b.vx * s + b.vy * c;
            b.vx = vx;
            // Its loops stay on screen, where you can watch it.
            if (b.x < -80) b.x = W + 60;
            if (b.x > W + 80) b.x = -60;
            if (b.y < viewTop + 60) b.vy = Math.abs(b.vy);
            if (b.y > viewBottom - 40) b.vy = -Math.abs(b.vy);
          } else if (b.kind === "satellite" && !still && live.ready) {
            // In orbit round the eye, nose along its path; thrown off, it
            // drifts back into orbit.
            b.wander += dt * 0.32;
            const rx = live.radius * 2.7;
            const ry = live.radius * 1.75;
            const tx = ex + Math.cos(b.wander) * rx;
            const ty = ey + Math.sin(b.wander) * ry;
            const wantX = -Math.sin(b.wander) * rx * 0.32 + (tx - b.x) * 1.6;
            const wantY = Math.cos(b.wander) * ry * 0.32 + (ty - b.y) * 1.6;
            const k = Math.min(1, dt * (speed > 300 ? 0.6 : 2.4));
            b.vx += (wantX - b.vx) * k;
            b.vy += (wantY - b.vy) * k;
          } else if (!still) {
            // Drift: wander slowly; throws ease back into it.
            b.wander += (Math.random() - 0.5) * dt * 1.6;
            let want = DRIFT;
            if (b.kind === "cat") {
              // Paddles about a little quicker, and swims away from the hand.
              want = 20;
              const dx = b.x - ptr.x;
              const dy = b.y - ptr.y;
              const d = Math.hypot(dx, dy);
              const fleeing = ptr.inside && d < 170 && d > 0.1;
              if (fleeing) {
                b.vx += (dx / d) * 1100 * dt;
                b.vy += (dy / d) * 1100 * dt;
              }
              b.el.classList.toggle("is-fleeing", fleeing);
            }
            const ease = Math.min(1, dt * (speed > 60 ? 0.9 : 0.6));
            b.vx += (Math.cos(b.wander) * want - b.vx) * ease;
            b.vy += (Math.sin(b.wander) * want - b.vy) * ease;
          } else {
            b.vx *= 0.9;
            b.vy *= 0.9;
          }

          // A woken black hole draws everything in and swings it round.
          if (hole && hole !== b) {
            const dx = hole.x - b.x;
            const dy = hole.y - b.y;
            const d = Math.hypot(dx, dy);
            if (d > 1) {
              // Felt across the whole page, hardest up close.
              const f = Math.max(0.35, Math.min(1, 1.6 - d / 1200)) * 1500 * dt;
              b.vx += (dx / d) * f - (dy / d) * f * 0.55;
              b.vy += (dy / d) * f + (dx / d) * f * 0.55;
              b.vx *= 1 - dt * 1.5;
              b.vy *= 1 - dt * 1.5;
              b.va += dt * 6;
            }
          }

          // Walls round the page: soft near the edge, hard at it, so nothing
          // is ever pushed out of reach (or under the nav at the very top).
          if (!(b.kind === "plane" && acting)) {
            if (b.x < MARGIN) b.vx += (MARGIN - b.x) * dt * 3;
            if (b.x > W - MARGIN) b.vx -= (b.x - W + MARGIN) * dt * 3;
            if (b.y < 96) b.vy += (96 - b.y) * dt * 3;
            if (b.y > H - MARGIN) b.vy -= (b.y - H + MARGIN) * dt * 3;
            const minX = b.size / 2 + 6;
            const minY = 72 + b.size / 2;
            const bounce = b.kind === "ball" ? 0.9 : 1;
            if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx) * bounce; }
            if (b.x > W - minX) { b.x = W - minX; b.vx = -Math.abs(b.vx) * bounce; }
            if (b.y < minY) { b.y = minY; b.vy = Math.abs(b.vy) * bounce; }
            if (b.y > H - b.size / 2) { b.y = H - b.size / 2; b.vy = -Math.abs(b.vy) * bounce; }
          }

          // The eye: drifting things steer round it; fast ones hit it and bounce.
          const nx = (b.x - ex) / eyeRx;
          const ny = (b.y - ey) / eyeRy;
          const n = Math.hypot(nx, ny);
          // Nothing collides with the eye or steers round it: things pass
          // straight over. Only the armed chilli does something there.
          if (live.ready && n < 1 && b.kind === "chilli" && b.on) feed();

          // Steer round the text blocks, toward their nearest edge.
          if (!(b.kind === "plane" && acting) && !hole && b.kind !== "satellite") {
            for (const k of keepOut) {
              const pad = 8;
              const lx = k.left - r.left - pad - b.size / 2;
              const rx = k.right - r.left + pad + b.size / 2;
              const ty = k.top - r.top - pad - b.size / 2;
              const by = k.bottom - r.top + pad + b.size / 2;
              if (b.x > lx && b.x < rx && b.y > ty && b.y < by) {
                const out = [b.x - lx, rx - b.x, b.y - ty, by - b.y];
                const m = Math.min(...out);
                const push = 260 * dt;
                if (m === out[0]) b.vx -= push;
                else if (m === out[1]) b.vx += push;
                else if (m === out[2]) b.vy -= push;
                else b.vy += push;
              }
            }
          }

          // Keep a little room between objects.
          for (const o of bodies) {
            if (o === b || o.where !== "world") continue;
            const dx = b.x - o.x;
            const dy = b.y - o.y;
            const d = Math.hypot(dx, dy);
            const room = (b.size + o.size) * 0.42 * (hole ? 0.6 : 1);
            if (d < room && d > 0.1) {
              b.vx += (dx / d) * (room - d) * dt * 4;
              b.vy += (dy / d) * (room - d) * dt * 4;
            }
          }

          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Turning: the plane flies nose first; a lit flashlight aims at the
          // eye; the cat stays upright; everything else spins lazily.
          if (b.kind === "plane") {
            const head = Math.atan2(b.vy, b.vx);
            const target = acting ? head : Math.max(-0.5, Math.min(0.5, head * 0.15));
            b.a += Math.atan2(Math.sin(target - b.a), Math.cos(target - b.a)) * Math.min(1, dt * 6);
          } else if (b.kind === "flashlight" && b.on && root.dataset.lit === "yes") {
            const target = Math.atan2(ey - b.y, ex - b.x);
            b.a += Math.atan2(Math.sin(target - b.a), Math.cos(target - b.a)) * Math.min(1, dt * 3);
            b.va = 0;
          } else if (b.kind === "cat") {
            const target = Math.max(-0.35, Math.min(0.35, b.vx / 600));
            b.a += (target - b.a) * Math.min(1, dt * 4);
          } else {
            b.va += ((b.va >= 0 ? 0.12 : -0.12) - b.va) * Math.min(1, dt * (b.kind === "ball" ? 0.7 : 1.4));
            b.a += b.va * dt;
          }
        }

        b.squish = Math.max(0, b.squish - dt * 3.2);
        const sq = Math.sin(b.squish * Math.PI) * 0.22;
        // The cat faces the way it swims.
        const face = b.kind === "cat" && b.vx < -8 ? -1 : 1;
        b.el.style.transform = `translate(${(b.x - b.size / 2).toFixed(1)}px, ${(b.y - b.size / 2).toFixed(1)}px) rotate(${b.a.toFixed(3)}rad) scale(${((1 + sq) * face).toFixed(3)}, ${(1 - sq).toFixed(3)})`;
      }

      // Tell the eye what is worth watching.
      const vis = (b: Body) => ({ x: b.x + r.left, y: b.y + r.top });
      const busy =
        bodies.find((b) => b.drag) ??
        bodies.find((b) => b.kind === "plane" && b.until > now && b.where === "world") ??
        bodies.find((b) => b.where === "world" && Math.hypot(b.vx, b.vy) > 220);
      if (busy) {
        const p = vis(busy);
        live.attend.x = p.x;
        live.attend.y = p.y;
        live.attend.until = now + 160;
      }
      live.objects = bodies.filter((b) => b.where === "world").map(vis);
      const flash = bodies[0];
      const fp = vis(flash);
      // The lens end, for the light: the flashlight points along its rotation.
      live.flash.x = fp.x + Math.cos(flash.a) * LENS;
      live.flash.y = fp.y + Math.sin(flash.a) * LENS;
      live.flash.on = flash.on && flash.where !== "bag";

      raf = requestAnimationFrame(tick);
    };

    layer.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      bag.removeEventListener("click", toggleBag);
      layer.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerdown", onEyeDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <>
      <div ref={layerRef} className="floaters">
        {SPECS.map((s) => (
          <div
            key={s.kind}
            className={`floater floater-${s.kind}`}
            data-floater={s.kind}
            role="img"
            aria-label={s.label}
            style={{ width: s.size, height: s.size }}
          >
            {s.kind === "flashlight" && <span className="fl-beam" aria-hidden="true" />}
            {s.kind === "satellite" && (
              <span className="fl-ping" aria-hidden="true">
                <span />
                <span />
              </span>
            )}
            <span
              className="sprite"
              style={
                CELL[s.kind] !== undefined
                  ? ({ "--cell": CELL[s.kind], "--squeak": DUCK_SQUEAK } as React.CSSProperties)
                  : undefined
              }
            />
          </div>
        ))}
      </div>
      <button ref={bagRef} type="button" className="backpack" aria-label="Black hole, empty" aria-expanded="false">
        <span className="backpack-hole" aria-hidden="true" />
      </button>
    </>
  );
}
