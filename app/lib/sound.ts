// Sound effects (made with ElevenLabs, files in /public/sounds).
// Loaded on the first tap or key press (browsers only allow audio after one),
// played through Web Audio so they overlap and can be pitched.
// <html data-sound="off"> mutes everything; the Sound control sets it.

export type Sfx =
  | "click" | "plane" | "cat" | "chilli" | "coffee" | "duck"
  | "swallow" | "release" | "ping" | "wake";

const FILES: Sfx[] = ["click", "plane", "cat", "chilli", "coffee", "duck", "swallow", "release", "ping", "wake"];

let ctx: AudioContext | null = null;
const buffers = new Map<Sfx, AudioBuffer>();
const lastAt = new Map<Sfx, number>();

function load() {
  if (ctx || typeof window === "undefined") return;
  try {
    ctx = new AudioContext();
  } catch {
    return;
  }
  for (const name of FILES) {
    fetch(`/sounds/${name}.m4a`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((data) => ctx!.decodeAudioData(data))
      .then((buf) => buffers.set(name, buf))
      .catch(() => {}); // a missing sound is just silence
  }
}

if (typeof window !== "undefined") {
  const first = () => {
    load();
    ctx?.resume();
  };
  window.addEventListener("pointerdown", first, { capture: true, passive: true });
  window.addEventListener("keydown", first, { capture: true });
}

// Until "release" exists on its own, it is the swallow played backwards.
function reversed(buf: AudioBuffer) {
  const out = ctx!.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const src = buf.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < src.length; i++) dst[i] = src[src.length - 1 - i];
  }
  return out;
}

export function play(name: Sfx, opts: { volume?: number; rate?: number; gap?: number; echo?: boolean } = {}) {
  if (!ctx || document.documentElement.dataset.sound === "off") return;
  const now = performance.now();
  if (now - (lastAt.get(name) ?? -1e9) < (opts.gap ?? 60)) return;
  let buf = buffers.get(name);
  if (!buf && name === "release" && buffers.has("swallow")) {
    buf = reversed(buffers.get("swallow")!);
    buffers.set("release", buf);
  }
  if (!buf) return;
  lastAt.set(name, now);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = opts.rate ?? 1;
  const gain = ctx.createGain();
  gain.gain.value = (opts.volume ?? 1) * 0.55;
  src.connect(gain).connect(ctx.destination);
  if (opts.echo) {
    // A fading echo: each repeat a little quieter and duller.
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.24;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.42;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2600;
    gain.connect(delay);
    delay.connect(tone).connect(feedback).connect(delay);
    tone.connect(ctx.destination);
  }
  src.start();
}
