// Paints the big eye as pixel art: the same shapes the SVG uses, drawn into a
// tiny canvas (one canvas pixel = PX viewBox units) and shown scaled up with
// crisp pixels. Far cheaper than filtering the SVG every frame.
//
// The white gets a 4x4 ordered (Bayer) dither from white to shade toward the
// corners and under the upper lid, like the sprites.

export const PX = 4;
const VW = 480;
const VH = 300;
const W = VW / PX;
const H = VH / PX;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

type RGBA = [number, number, number, number];

function parse(c: string): RGBA {
  c = c.trim();
  if (c.startsWith("#")) {
    const h = c.length === 4 ? c.slice(1).replace(/./g, (x) => x + x) : c.slice(1, 7);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  const m = c.match(/[\d.]+/g);
  if (!m) return [0, 0, 0, 0];
  return [+m[0], +m[1], +m[2], m[3] !== undefined ? +m[3] : 1];
}

const KEYS = ["--eye-white", "--eye-shade", "--eye-pupil", "--eye-glint", "--eye-ink"] as const;

export type EyeFrame = {
  outline: string; // the eye's shape (path d)
  lash: string; // the upper lid line
  crease: string;
  creaseOpacity: number;
  top: number; // upper lid's highest point, for its shadow
  lookX: number;
  lookY: number;
  pupilRx: number;
  pupilRy: number;
  pupilCx: number;
  pupilCy: number;
  glintCx: number;
  glintCy: number;
  pong?: { l: number; r: number; me: number; eye: number; of: number } | null; // the pupil is the ball
  dt: number;
};

export function makePainter(canvas: HTMLCanvasElement, root: HTMLElement) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const target = {} as Record<(typeof KEYS)[number], RGBA>;
  const now = {} as Record<(typeof KEYS)[number], RGBA>;
  let first = true;

  const readColours = () => {
    const cs = getComputedStyle(root);
    for (const k of KEYS) target[k] = parse(cs.getPropertyValue(k));
    if (first) {
      for (const k of KEYS) now[k] = [...target[k]] as RGBA;
      first = false;
    }
  };
  readColours();
  const observer = new MutationObserver(readColours);
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme", "data-eye"] });

  const css = (c: RGBA) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3]})`;

  function paint(f: EyeFrame) {
    // Colours ease toward their targets (the red flush, the flashlight's negative).
    const k = Math.min(1, f.dt * 6);
    for (const key of KEYS) for (let i = 0; i < 4; i++) now[key][i] += (target[key][i] - now[key][i]) * k;
    const white = now["--eye-white"];
    const shade = now["--eye-shade"];

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);

    const ink = now["--eye-ink"];
    if (f.creaseOpacity > 0.02) {
      ctx.globalAlpha = 0.7 * f.creaseOpacity;
      ctx.strokeStyle = css(ink);
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke(new Path2D(f.crease));
      ctx.globalAlpha = 1;
    }

    // The white, in one exact colour: the dither pass below finds it by colour.
    const shape = new Path2D(f.outline);
    ctx.fillStyle = `rgb(${white[0] | 0},${white[1] | 0},${white[2] | 0})`;
    ctx.fill(shape);

    ctx.save();
    ctx.clip(shape);
    ctx.translate(f.lookX, f.lookY);
    ctx.fillStyle = css(now["--eye-pupil"]);
    ctx.beginPath();
    ctx.ellipse(f.pupilCx, f.pupilCy, Math.max(0, f.pupilRx), Math.max(0, f.pupilRy), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(now["--eye-glint"]);
    ctx.beginPath();
    ctx.arc(f.glintCx, f.glintCy, f.pong ? 4 : 9, 0, Math.PI * 2);
    ctx.fill();
    if (f.pong) {
      // Pong: two paddles and a dashed net, the pupil the ball between them.
      ctx.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
      ctx.fillStyle = css(now["--eye-pupil"]);
      ctx.fillRect(f.pupilCx - 132, f.pupilCy + f.pong.l - 26, 12, 52);
      ctx.fillRect(f.pupilCx + 120, f.pupilCy + f.pong.r - 26, 12, 52);
      ctx.globalAlpha = 0.35;
      for (let y = -88; y < 88; y += 20) ctx.fillRect(f.pupilCx - 2, f.pupilCy + y, 4, 10);
      // The score: a pip per point, yours on the left, the eye's on the right.
      for (let i = 0; i < f.pong.of; i++) {
        ctx.globalAlpha = i < f.pong.me ? 1 : 0.22;
        ctx.fillRect(f.pupilCx - 40 - i * 20, f.pupilCy - 104, 12, 12);
        ctx.globalAlpha = i < f.pong.eye ? 1 : 0.22;
        ctx.fillRect(f.pupilCx + 28 + i * 20, f.pupilCy - 104, 12, 12);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    ctx.strokeStyle = css(ink);
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.stroke(new Path2D(f.lash));

    // Pixel pass: hard edges, and the dither on the white.
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    const wr = white[0] | 0;
    const wg = white[1] | 0;
    const wb = white[2] | 0;
    for (let y = 0; y < H; y++) {
      const vy = (y + 0.5) * PX;
      const ey = (vy - 156) / 0.62;
      // Under the upper lid: a band of shadow.
      const lid = Math.max(0, 1 - (vy - f.top) / 44) * 0.4;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const a = d[i + 3];
        if (a === 0) continue;
        const isWhite = Math.abs(d[i] - wr) < 3 && Math.abs(d[i + 1] - wg) < 3 && Math.abs(d[i + 2] - wb) < 3;
        if (isWhite || a < 255) {
          if (a < 128) {
            d[i + 3] = isWhite ? 0 : a < 40 ? 0 : a;
            if (isWhite || a < 40) continue;
          } else if (isWhite) {
            d[i + 3] = 255;
          }
        }
        if (!isWhite) continue;
        const vx = (x + 0.5) * PX - 240;
        const u = Math.hypot(vx, ey) / 236;
        const level = Math.min(1, Math.max(0, (u - 0.66) / 0.34) ** 1.4 + lid);
        if (level > BAYER[(y & 3) * 4 + (x & 3)]) {
          d[i] = shade[0];
          d[i + 1] = shade[1];
          d[i + 2] = shade[2];
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  return { paint, dispose: () => observer.disconnect() };
}
