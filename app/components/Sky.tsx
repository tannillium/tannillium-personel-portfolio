"use client";

import { useEffect, useRef } from "react";
import { live } from "../lib/eye";

// Star colours by temperature, hottest first: blue, blue-white, white,
// yellow-white, orange, red. Light theme uses ink versions of the same.
const STAR_DARK = ["#9fbcff", "#cfdcff", "#f3f1ea", "#ffeccb", "#ffcf9c", "#ffad8f"];
const STAR_LIGHT = ["#2b3f73", "#3c4a68", "#22241f", "#4f4325", "#6e4220", "#7a3022"];
// How common each colour is among the stars you can see.
const COLOUR_WEIGHTS = [0.08, 0.2, 0.36, 0.18, 0.13, 0.05];
const WHITE = 2;

type Star = {
  r: number; // distance from the pole (the big eye)
  a: number; // angle around it
  depth: number; // 0 far, 1 near: parallax and trail weight
  b: number; // brightness, 0 faint … 1 brightest
  col: number; // index into the colour table
  phase: number;
  freq: number; // scintillation speed
  trails: boolean; // leaves an arc during the loading burst
};

type Meteor = { x: number; y: number; dx: number; dy: number; age: number; life: number; len: number };

const TAU = Math.PI * 2;

const TRAIL_SHARE = 0.32; // share of field stars that leave a trail

function pickColour() {
  let u = Math.random();
  for (let i = 0; i < COLOUR_WEIGHTS.length; i++) {
    u -= COLOUR_WEIGHTS[i];
    if (u <= 0) return i;
  }
  return WHITE;
}

export default function Sky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const root = document.documentElement;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let stars: Star[] = [];
    let colours = STAR_DARK;
    let light = false;
    let colour = root.dataset.colour !== "off";
    let running = root.dataset.motion !== "paused";
    let raf = 0;
    let t = 0;
    const spin = 0; // the sky no longer turns; kept for the band's angle
    let last = performance.now();

    // A faint band of the Milky Way, rendered once per size and theme.
    const band = document.createElement("canvas");
    const bandSize = { r: 0 };

    const meteors: Meteor[] = [];
    let nextMeteor = 4;

    // The pole the sky turns around: where the big eye sits with the page at
    // the top, remembered after the eye scrolls away.
    const home = { x: 0, y: 0, known: false };
    const pole = () => {
      if (live.ready) {
        home.x = live.x;
        home.y = live.y + window.scrollY;
        home.known = true;
      }
      return home.known ? home : { x: w / 2, y: h * 0.4 };
    };

    function readTheme() {
      light = root.dataset.theme === "light";
      colours = light ? STAR_LIGHT : STAR_DARK;
      colour = root.dataset.colour !== "off";
      buildBand();
    }

    // The band runs a little off the pole, tilted, made of soft overlapping glows.
    const BAND_ANGLE = -0.5;
    const BAND_OFFSET = 0.12;
    function bandPoint(along: number, across: number) {
      const ca = Math.cos(BAND_ANGLE);
      const sa = Math.sin(BAND_ANGLE);
      const off = Math.min(w, h) * BAND_OFFSET;
      return { x: along * ca - (across + off) * sa, y: along * sa + (across + off) * ca };
    }

    function buildBand() {
      const reach = Math.hypot(w, h) * 0.85;
      bandSize.r = reach;
      const size = Math.round(reach * 2);
      band.width = size;
      band.height = size;
      const g = band.getContext("2d")!;
      g.clearRect(0, 0, size, size);
      const tone = light ? "40,38,32" : "226,222,236";
      const strength = light ? 0.007 : 0.009;
      const width = Math.min(w, h) * 0.16;
      for (let i = 0; i < 220; i++) {
        const along = (Math.random() * 2 - 1) * reach;
        const across = (Math.random() + Math.random() + Math.random() - 1.5) * width;
        const p = bandPoint(along, across);
        const r = width * (0.35 + Math.random() * 0.9);
        const grad = g.createRadialGradient(reach + p.x, reach + p.y, 0, reach + p.x, reach + p.y, r);
        grad.addColorStop(0, `rgba(${tone},${strength})`);
        grad.addColorStop(1, `rgba(${tone},0)`);
        g.fillStyle = grad;
        g.fillRect(reach + p.x - r, reach + p.y - r, r * 2, r * 2);
      }
    }

    function addStar(x: number, y: number, b: number, col: number, trails = false) {
      stars.push({
        r: Math.hypot(x, y),
        a: Math.atan2(y, x),
        // Most stars are far away; a few are near.
        depth: Math.pow(Math.random(), 1.8),
        b,
        col,
        phase: Math.random() * TAU,
        freq: 1.5 + Math.random() * 3.5,
        trails,
      });
    }

    function seed() {
      const reach = Math.hypot(w, h) * 0.85;
      const area = w * h;
      stars = [];

      // The field: many faint stars, few bright ones.
      const field = Math.round(Math.max(1040, Math.min(2470, area / 430)));
      for (let i = 0; i < field; i++) {
        const r = 8 + Math.sqrt(Math.random()) * reach;
        const a = Math.random() * TAU;
        const b = Math.pow(Math.random(), 3.4);
        // Bright stars always trail; only some faint ones do, so the arcs stay sparse.
        addStar(Math.cos(a) * r, Math.sin(a) * r, b, pickColour(), b > 0.3 || Math.random() < TRAIL_SHARE);
        // Some bright stars have a close companion.
        if (b > 0.5 && Math.random() < 0.18) {
          const ca = Math.random() * TAU;
          const cd = 3 + Math.random() * 3;
          addStar(Math.cos(a) * r + Math.cos(ca) * cd, Math.sin(a) * r + Math.sin(ca) * cd, b * 0.35, pickColour());
        }
      }

      // The Milky Way: a crowd of very faint stars along the band.
      const bandCount = Math.round(Math.max(650, Math.min(1690, area / 615)));
      const width = Math.min(w, h) * 0.13;
      for (let i = 0; i < bandCount; i++) {
        const p = bandPoint((Math.random() * 2 - 1) * reach, (Math.random() + Math.random() + Math.random() - 1.5) * width);
        addStar(p.x, p.y, Math.pow(Math.random(), 5) * 0.7, pickColour());
      }

      // A few open clusters of young, blue-white stars.
      for (let c = 0; c < 5; c++) {
        const r = Math.min(w, h) * (0.3 + Math.random() * 0.7);
        const a = Math.random() * TAU;
        const cx = Math.cos(a) * r;
        const cy = Math.sin(a) * r;
        const n = 10 + Math.floor(Math.random() * 21);
        const spread = 8 + Math.random() * 14;
        for (let i = 0; i < n; i++) {
          const g1 = (Math.random() + Math.random() - 1) * spread;
          const g2 = (Math.random() + Math.random() - 1) * spread;
          addStar(cx + g1, cy + g2, 0.15 + Math.pow(Math.random(), 2) * 0.6, Math.random() < 0.7 ? 1 : 0);
        }
      }

      // Draw by colour, so the canvas switches fill colour as little as possible.
      stars.sort((p, q) => p.col - q.col);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      readTheme();
      seed();
      if (!running) draw(0);
    }



    function draw(dt: number) {
      const C = ctx!;
      const sy = window.scrollY;
      const p = pole();
      C.clearRect(0, 0, w, h);


      // The Milky Way glow, turning with the sky.
      const bandY = p.y - sy * 0.12;
      C.save();
      C.translate(p.x, bandY);
      C.rotate(spin);
      C.globalAlpha = 1;
      C.drawImage(band, -bandSize.r, -bandSize.r);
      C.restore();


      let fill = -1;
      for (const s of stars) {
        const col = colour ? s.col : WHITE;
        const ang = s.a + spin;
        // Depth: near stars slide further with scroll than far ones.
        const cy = p.y - sy * (0.04 + s.depth * s.depth * 0.5);
        const x = p.x + Math.cos(ang) * s.r;
        const y = cy + Math.sin(ang) * s.r;


        if (x < -50 || x > w + 50 || y < -50 || y > h + 50) continue;

        // Scintillation: small, quick flickers; faint stars flicker more.
        const flicker = 1 - (0.38 - s.b * 0.25) * (0.5 + 0.5 * Math.sin(t * s.freq + s.phase)) * (0.5 + 0.5 * Math.sin(t * s.freq * 1.7 + s.phase * 2));
        // Far stars are dimmer and smaller; near ones fuller and brighter.
        const near = 0.5 + s.depth * 0.6;
        const alpha = Math.min(1, (0.16 + s.b * 0.85) * flicker * (0.5 + s.depth * 0.55));

        // Pixel stars: whole-pixel squares, and the brightest get a little
        // plus-shaped cross instead of a soft halo.
        if (fill !== col) {
          C.fillStyle = colours[col];
          fill = col;
        }
        const px = Math.round(x);
        const py = Math.round(y);
        const size = s.b > 0.6 && near > 0.9 ? 3 : s.b > 0.25 ? 2 : 1;
        C.globalAlpha = alpha;
        C.fillRect(px - (size >> 1), py - (size >> 1), size, size);
        if (s.b > 0.9) {
          const arm = s.b > 0.97 ? 3 : 2;
          C.globalAlpha = alpha * 0.75;
          C.fillRect(px - (size >> 1) - arm, py, arm, 1);
          C.fillRect(px + size - (size >> 1), py, arm, 1);
          C.fillRect(px, py - (size >> 1) - arm, 1, arm);
          C.fillRect(px, py + size - (size >> 1), 1, arm);
        }
      }


      // Now and then a long, faint meteor crosses the sky.
      if (dt > 0) {
        nextMeteor -= dt;
        if (nextMeteor <= 0 && meteors.length === 0) {
          nextMeteor = 4.2 + Math.random() * 6.6; // about one every 7.5s
          const dir = Math.random() < 0.5 ? -1 : 1;
          const ang = 0.25 + Math.random() * 0.45;
          const speed = Math.max(w, h) * (0.8 + Math.random() * 0.5);
          meteors.push({
            x: dir < 0 ? w * (0.55 + Math.random() * 0.5) : w * (Math.random() * 0.45),
            y: h * Math.random() * 0.45,
            dx: Math.cos(ang) * speed * dir,
            dy: Math.sin(ang) * speed,
            age: 0,
            life: 0.8 + Math.random() * 0.5,
            len: Math.max(w, h) * (0.1 + Math.random() * 0.1),
          });
        }
        for (const m of meteors) {
          m.age += dt;
          m.x += m.dx * dt;
          m.y += m.dy * dt;
        }
        for (let i = meteors.length - 1; i >= 0; i--) if (meteors[i].age >= meteors[i].life) meteors.splice(i, 1);
      }
      for (const m of meteors) {
        const sp = Math.hypot(m.dx, m.dy) || 1;
        const tx = m.x - (m.dx / sp) * m.len;
        const ty = m.y - (m.dy / sp) * m.len;
        const grad = C.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, colours[WHITE]);
        grad.addColorStop(1, "transparent");
        const fade = Math.sin((m.age / m.life) * Math.PI);
        C.globalAlpha = 0.5 * fade;
        C.strokeStyle = grad;
        C.lineWidth = 1;
        C.lineCap = "butt";
        C.beginPath();
        C.moveTo(m.x, m.y);
        C.lineTo(tx, ty);
        C.stroke();
      }
      C.globalAlpha = 1;
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      draw(dt);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    const onScroll = () => {
      if (!running) draw(0);
    };

    const observer = new MutationObserver(() => {
      readTheme();
      const nowRunning = root.dataset.motion !== "paused";
      if (nowRunning !== running) {
        running = nowRunning;
        if (running) start();
        else cancelAnimationFrame(raf);
      }
      if (!running) draw(0);
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-colour", "data-motion"] });

    resize();
    if (running) start();
    else draw(0);

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="sky" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
