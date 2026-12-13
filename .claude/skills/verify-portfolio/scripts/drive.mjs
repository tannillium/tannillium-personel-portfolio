#!/usr/bin/env node
// Drive the portfolio in a throwaway headless Chrome with real mouse input,
// and write evidence (screenshots, an attribute-change log, a report).
//
//   node drive.mjs <scenario|all> [--url http://localhost:3000/] [--out DIR] [--headed]
//
// Scenarios: dark-intro, cursor, big-eye, floaters, backpack, star-trails, theme. No npm deps:
// Chrome DevTools Protocol over Node's built-in WebSocket (Node 22+).
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../../..");
const args = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : dflt;
};
const scenarioArg = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1]?.startsWith("--") !== true) ?? "all";
const URL_ = flag("--url", process.env.VERIFY_URL ?? "http://localhost:3000/");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const OUT = resolve(flag("--out", join(ROOT, ".verify", "evidence", stamp)));
const CHROME =
  process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const W = 1280;
const H = 800;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Chrome + CDP ----------

async function launchChrome() {
  if (!existsSync(CHROME)) throw new Error(`Chrome not found at ${CHROME} (set CHROME_PATH)`);
  const profile = mkdtempSync(join(tmpdir(), "verify-portfolio-"));
  const proc = spawn(
    CHROME,
    [
      args.includes("--headed") ? "" : "--headless=new",
      `--user-data-dir=${profile}`,
      "--remote-debugging-port=0",
      `--window-size=${W},${H}`,
      "--force-device-scale-factor=1",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "about:blank",
    ].filter(Boolean),
    { stdio: "ignore" },
  );
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  // Stop the Chrome this script started (never any other), wait for it to
  // exit so it stops writing to its profile, then delete the profile.
  const stop = async () => {
    const exited = new Promise((r) => proc.once("exit", r));
    try {
      proc.kill("SIGTERM");
    } catch {}
    await Promise.race([exited, sleep(5000)]);
    if (proc.exitCode === null && proc.signalCode === null) proc.kill("SIGKILL");
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  return { ws: page.webSocketDebuggerUrl, stop };
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { ok, fail } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
    } else if (msg.method) listeners.forEach((l) => l(msg));
  };
  const send = (method, params = {}) =>
    new Promise((ok, fail) => {
      pending.set(++id, { ok, fail });
      ws.send(JSON.stringify({ id, method, params }));
    });
  return new Promise((ok) => (ws.onopen = () => ok({ send, on: (f) => listeners.push(f), close: () => ws.close() })));
}

// Records every change to the page-level switches and the cursor's state,
// with timestamps, from before the app's own scripts run.
const RECORDER = `
  window.__verify = { log: [] };
  const rec = (node, m) => window.__verify.log.push({ t: Math.round(performance.now()), node, attr: m.attributeName, value: m.target.getAttribute(m.attributeName) });
  // Runs before <html> exists, so watch the whole document for the root's switches.
  new MutationObserver((ms) => ms.forEach((m) => m.target === document.documentElement && rec("html", m))).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-lit", "data-blink", "data-warp", "data-theme", "data-motion", "data-eye", "data-grab"] });
  document.addEventListener("DOMContentLoaded", () => {
    const c = document.querySelector(".cursor");
    if (c) new MutationObserver((ms) => ms.forEach((m) => rec("cursor", m))).observe(c, { attributes: true, attributeFilter: ["class", "data-pose"] });
  });
`;

// ---------- Page helpers ----------

function pageApi(cdp, dir) {
  const evaluate = async (expr) => {
    const r = await cdp.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`eval failed: ${expr}\n${JSON.stringify(r.exceptionDetails)}`);
    return r.result.value;
  };
  const mouse = { x: 5, y: 5 };
  const move = async (x, y, steps = 12) => {
    for (let i = 1; i <= steps; i++) {
      const px = mouse.x + ((x - mouse.x) * i) / steps;
      const py = mouse.y + ((y - mouse.y) * i) / steps;
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: px, y: py, pointerType: "mouse" });
      await sleep(16);
    }
    mouse.x = x;
    mouse.y = y;
  };
  const press = (type) =>
    cdp.send("Input.dispatchMouseEvent", { type, x: mouse.x, y: mouse.y, button: "left", clickCount: 1, pointerType: "mouse" });
  const drag = async (x0, y0, x1, y1, steps = 12) => {
    await move(x0, y0);
    await press("mousePressed");
    await move(x1, y1, steps);
    await press("mouseReleased");
  };
  const click = async (x, y) => {
    await move(x, y);
    await press("mousePressed");
    await sleep(40);
    await press("mouseReleased");
  };
  const rect = (sel) =>
    evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r && { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; })()`);
  // The floating object actually under a point (another one may cover it).
  const topFloater = (x, y) => evaluate(`document.elementFromPoint(${x}, ${y})?.closest("[data-floater]")?.dataset.floater ?? null`);
  const attr = (name) => evaluate(`document.documentElement.getAttribute(${JSON.stringify(name)})`);
  const waitFor = async (expr, timeout = 5000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await evaluate(expr)) return true;
      await sleep(50);
    }
    return false;
  };
  let shot = 0;
  const screenshot = async (name) => {
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    const file = join(dir, `${String(++shot).padStart(2, "0")}-${name}.png`);
    writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  };
  // Share of sky-canvas pixels brighter than a threshold: stars and trails.
  const skyInk = () =>
    evaluate(`(() => { const c = document.querySelector("canvas.sky"); const g = c.getContext("2d"); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 90) n++; return n / (d.length / 16); })()`);
  const log = () => evaluate("window.__verify.log");
  return { evaluate, move, click, drag, press, mouse, topFloater, rect, attr, waitFor, screenshot, skyInk, log };
}

// ---------- Scenarios ----------
// Each returns a list of checks: { name, pass, detail }.

const scenarios = {
  // Opens dark with the eye asleep; finding it with the hand's glow wakes it
  // (stir, heavy lids, coming round) and the lights come up.
  async "dark-intro"(p) {
    const checks = [];
    checks.push({ name: "opens dark", pass: (await p.attr("data-lit")) === "no", detail: await p.attr("data-lit") });
    checks.push({ name: "eye asleep", pass: (await p.attr("data-eye")) === "asleep", detail: await p.attr("data-eye") });
    // A mouse already resting on the eye when the page opens must not wake it.
    const eye0 = await p.rect("[data-testid=big-eye]");
    await p.move(eye0.cx, eye0.cy, 1);
    await p.move(eye0.cx + 3, eye0.cy + 2, 2);
    await sleep(1500);
    checks.push({ name: "a mouse resting on the eye at load does not wake it", pass: (await p.attr("data-lit")) === "no" && (await p.attr("data-eye")) === "asleep", detail: { lit: await p.attr("data-lit"), eye: await p.attr("data-eye") } });
    await p.move(80, 80);
    checks.push({ name: "hint visible", pass: await p.evaluate(`getComputedStyle(document.querySelector(".dark-hint")).display !== "none"`) });
    await p.screenshot("dark-searching");
    const eye = await p.rect("[data-testid=big-eye]");
    const before = (await p.log()).length;
    await p.move(eye.cx, eye.cy, 20);
    const found = await p.evaluate("performance.now()");
    await sleep(350);
    await p.screenshot("eye-stirring");
    await sleep(700);
    await p.screenshot("eye-waking");
    const lit = await p.waitFor(`document.documentElement.dataset.lit === "yes"`, 6000);
    const log = (await p.log()).slice(before);
    const at = log.find((e) => e.attr === "data-lit" && e.value === "yes")?.t;
    const took = at ? (at - found) / 1000 : null;
    checks.push({ name: "finding the eye wakes it", pass: log.some((e) => e.attr === "data-eye" && e.value === "waking") });
    checks.push({ name: "lights on ~2.6s after finding it (2.2–3.4s)", pass: lit && took !== null && took > 2.2 && took < 3.4, detail: took && `${took.toFixed(2)}s` });
    await sleep(600);
    await p.screenshot("lit");
    return checks;
  },

  // A hand: open at rest, pointing over links, opening wider over objects,
  // a fist while dragging.
  async cursor(p) {
    const checks = [];
    await lightsOn(p);
    const pose = () => p.evaluate(`document.querySelector(".cursor").dataset.pose`);
    await p.move(640, 130);
    await sleep(300);
    checks.push({ name: "open hand over empty space", pass: (await pose()) === "open" });
    await p.screenshot("hand-open");
    const link = await p.rect('.nav a[href="#about"]');
    await p.move(link.cx, link.cy);
    await sleep(300);
    checks.push({ name: "points at a link", pass: (await pose()) === "point" });
    await p.screenshot("hand-point");
    const duck = await p.rect("[data-floater=flashlight]");
    await p.move(duck.cx, duck.cy);
    await sleep(300);
    checks.push({ name: "opens wider over an object", pass: await p.evaluate(`document.querySelector(".cursor").classList.contains("is-ready")`), detail: { under: await p.topFloater(duck.cx, duck.cy), cls: await p.evaluate(`document.querySelector(".cursor").className`) } });
    await p.press("mousePressed");
    await p.move(duck.cx + 60, duck.cy + 40, 8);
    await sleep(100);
    checks.push({ name: "makes a fist while dragging", pass: (await pose()) === "grab" });
    await p.screenshot("hand-grab");
    await p.press("mouseReleased");
    return checks;
  },

  // The big eye follows the cursor, blinks (inverting the page) on a random
  // click, and pulling its lid down shuts it and turns the lights off.
  async "big-eye"(p) {
    const checks = [];
    await lightsOn(p);
    const look = () => p.evaluate(`document.querySelector("[data-testid=big-eye] .big-eye-pupil").parentElement.getAttribute("transform")`);
    const eye = await p.rect("[data-testid=big-eye]");
    await p.move(eye.cx, 20);
    await p.move(20, eye.cy);
    await sleep(500);
    const left = await look();
    await p.move(W - 20, eye.cy);
    await sleep(500);
    const right = await look();
    const dx = (s) => parseFloat(/translate\(([-\d.]+)/.exec(s ?? "")?.[1] ?? "NaN");
    checks.push({ name: "pupil follows the cursor", pass: dx(left) < -40 && dx(right) > 40, detail: { left, right } });
    await p.screenshot("eye-looking-right");

    const before = (await p.log()).length;
    await p.click(W - 60, 140);
    await sleep(500);
    checks.push({ name: "the page never inverts", pass: !(await p.log()).some((e) => e.attr === "data-blink") });

    // Pull the lid down from the top of the eye.
    await p.move(eye.cx, eye.y + eye.h * 0.3);
    await p.press("mousePressed");
    await p.move(eye.cx, eye.y + eye.h * 0.3 + eye.h * 0.7, 15);
    await p.screenshot("pulling-lid");
    await p.press("mouseReleased");
    const dark = await p.waitFor(`document.documentElement.dataset.lit === "no"`, 2000);
    checks.push({ name: "pulled shut turns the lights off", pass: dark });
    await sleep(900);
    await p.screenshot("shut-dark");
    checks.push({ name: "eye asleep in the dark", pass: (await p.attr("data-eye")) === "asleep" });
    // Scan down the middle of the eye: a shut eye has (almost) no inside.
    const gap = await p.evaluate(`(() => { const el = document.querySelector(".big-eye-white"); let n = 0; for (let y = 0; y <= 300; y += 0.5) if (el.isPointInFill(new DOMPoint(240, y))) n++; return n * 0.5; })()`);
    checks.push({ name: "shut eye is a single line (no white showing)", pass: gap <= 1, detail: `${gap} units open` });
    // Find it again: the hand has to leave the eye and come back.
    await p.move(60, 60, 15);
    await sleep(200);
    await p.move(eye.cx, eye.cy, 20);
    const relit = await p.waitFor(`document.documentElement.dataset.lit === "yes"`, 6000);
    checks.push({ name: "finding it again wakes it", pass: relit });
    await sleep(600);
    await p.screenshot("relit-eye-open");
    return checks;
  },

  // Each object does its own thing, and the eye reacts.
  async floaters(p) {
    const checks = [];
    await lightsOn(p);
    const eyeState = () => p.attr("data-eye");
    // Scroll the object into view (they float all down the page), then click
    // a spot where it, not a neighbour, is on top.
    const spot = async (kind) => {
      await p.evaluate(`document.querySelector("[data-floater=${kind}]").scrollIntoView({ block: "center", behavior: "instant" })`);
      await sleep(250);
      const r = await p.rect(`[data-floater=${kind}]`);
      for (const [fx, fy] of [[0.5, 0.5], [0.35, 0.5], [0.65, 0.5], [0.5, 0.35], [0.5, 0.65], [0.3, 0.3], [0.7, 0.7]]) {
        const x = r.x + r.w * fx;
        const y = r.y + r.h * fy;
        if ((await p.topFloater(x, y)) === kind) return { x, y, r };
      }
      return { x: r.cx, y: r.cy, r, covered: true };
    };
    // Moving targets (the satellite orbits): aim, then re-aim from right
    // beside it and press at once.
    const hit = async (kind) => {
      const first = await spot(kind);
      await p.move(first.x, first.y, 1);
      const s = await spot(kind);
      if (s.covered) console.log(`  (${kind}: no uncovered spot; rect ${JSON.stringify(s.r)} scrollY ${await p.evaluate("scrollY")} innerH ${await p.evaluate("innerHeight")})`);
      await p.move(s.x, s.y, 1);
      await p.press("mousePressed");
      await p.press("mouseReleased");
      return s.r;
    };
    const sawEye = async (from, value, wait = 500) => {
      await sleep(wait);
      return (await p.log()).slice(from).some((e) => e.attr === "data-eye" && e.value === value);
    };
    let n = (await p.log()).length;
    await hit("duck");
    checks.push({ name: "duck: the eye smiles", pass: await sawEye(n, "happy") });
    await p.screenshot("duck-happy");
    await sleep(1800);

    n = (await p.log()).length;
    await hit("coffee");
    checks.push({ name: "coffee: the eye goes wide", pass: await sawEye(n, "wide") });
    await p.screenshot("coffee-wide");
    await sleep(5200);

    n = (await p.log()).length;
    await hit("ball");
    checks.push({ name: "beach ball: the eye gets dizzy", pass: await sawEye(n, "dizzy", 300) });
    await p.screenshot("ball-dizzy");
    await sleep(1800);

    n = (await p.log()).length;
    await hit("satellite");
    checks.push({ name: "satellite: the eye listens", pass: await sawEye(n, "listen", 300) });
    await p.screenshot("satellite-ping");
    await sleep(2300);

    n = (await p.log()).length;
    await hit("flashlight");
    checks.push({ name: "flashlight on: the eye squints away", pass: await sawEye(n, "glare", 700) });
    await p.screenshot("flashlight-glare");
    n = (await p.log()).length;
    await hit("flashlight");
    await sleep(500);
    checks.push({ name: "flashlight off: the eye relaxes", pass: (await eyeState()) !== "glare" });

    const plane0 = await hit("plane");
    await sleep(30);
    checks.push({ name: "plane: the click lands", pass: await p.evaluate(`document.querySelector("[data-floater=plane]").classList.contains("is-acting")`) });
    await sleep(700);
    const plane1 = await p.rect("[data-floater=plane]");
    checks.push({ name: "plane: flies off", pass: Math.hypot(plane1.cx - plane0.cx, plane1.cy - plane0.cy) > 200, detail: { from: plane0, to: plane1 } });
    await p.screenshot("plane-flying");
    await sleep(3000);

    // The chilli: tap it, then tap the eye, and the eye goes red hot.
    await p.evaluate(`window.scrollTo({ top: 0, behavior: "instant" })`);
    await sleep(300);
    n = (await p.log()).length;
    await hit("chilli");
    await sleep(200);
    checks.push({ name: "chilli: picked up", pass: (await p.attr("data-spice")) === "on" });
    await p.evaluate(`window.scrollTo({ top: 0, behavior: "instant" })`);
    await sleep(250);
    const eyeNow = await p.rect("[data-testid=big-eye]");
    await p.click(eyeNow.cx, eyeNow.cy);
    checks.push({ name: "chilli fed to the eye: it goes red", pass: await sawEye(n, "spicy", 400) });
    checks.push({ name: "the white is red", pass: await p.evaluate(`getComputedStyle(document.documentElement).getPropertyValue("--eye-white").trim() === "#ff8a6e"`) });
    await p.screenshot("eye-spicy");
    await sleep(6800);

    // Throw something at the eye: it flinches, and the object bounces off.
    await p.evaluate(`window.scrollTo({ top: 0, behavior: "instant" })`);
    await sleep(300);
    n = (await p.log()).length;
    const eye = await p.rect("[data-testid=big-eye]");
    const near = await p.evaluate(`(() => { const e = document.querySelector("[data-testid=big-eye]").getBoundingClientRect(); let best = null; for (const el of document.querySelectorAll("[data-floater]")) { if (["satellite", "cat"].includes(el.dataset.floater)) continue; const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const d = Math.hypot(r.x + r.width / 2 - (e.x + e.width / 2), r.y + r.height / 2 - (e.y + e.height / 2)); if (!best || d < best.d) best = { d, kind: el.dataset.floater }; } return best?.kind; })()`);
    const ds = await spot(near);
    const duck = { cx: ds.x, cy: ds.y };
    await p.move(duck.cx, duck.cy);
    await p.press("mousePressed");
    await p.move(duck.cx + (eye.cx - duck.cx) * 0.5, duck.cy + (eye.cy - duck.cy) * 0.5, 3);
    await p.move(eye.cx, eye.cy, 3);
    await p.press("mouseReleased");
    checks.push({ name: "thrown at the eye: no collision, no flinch", pass: !(await sawEye(n, "flinch", 900)) });

    // Every sound that starts playing is noted by its length, so a check can
    // tell the old eye-hit sound (about 0.32s) no longer plays.
    await p.evaluate(`(() => { window.__sfx = []; const o = AudioBufferSourceNode.prototype.start; if (!o.__wrapped) { AudioBufferSourceNode.prototype.start = function (...a) { window.__sfx.push(this.buffer ? +this.buffer.duration.toFixed(2) : 0); return o.apply(this, a); }; AudioBufferSourceNode.prototype.start.__wrapped = true; } })()`);
    const hitSound = async () => { const l = await p.evaluate("window.__sfx.splice(0)"); return l.some((d) => d > 0.28 && d < 0.36); };
    await hitSound();

    // A real throw: a quick flick toward the eye, let go well short of it,
    // so it has to fly the rest of the way. Tried with each object on the
    // opening screen.
    for (const kind of ["flashlight", "cat", "satellite"]) {
      await sleep(2500);
      await p.evaluate(`window.__sfx.splice(0)`);
      n = (await p.log()).length;
      const ft = await spot(kind);
      // Finding it may have scrolled the page: aim at where the eye is now.
      const ey2 = await p.rect("[data-testid=big-eye]");
      await p.move(ft.x, ft.y);
      await p.press("mousePressed");
      for (let i = 1; i <= 6; i++) await p.move(ft.x + ((ey2.cx - ft.x) * 0.4 * i) / 6, ft.y + ((ey2.cy - ft.y) * 0.4 * i) / 6, 1);
      await p.press("mouseReleased");
      await sleep(1600);
      const flickLog = (await p.log()).slice(n).filter((e) => e.attr === "data-eye").map((e) => e.value);
      const heard = await hitSound();
      checks.push({ name: `${kind} flicked at the eye: flies over it, no flinch, no sound`, pass: !flickLog.includes("flinch") && !heard, detail: { eye: flickLog, heard } });
    }

    // Dragged slowly onto the eye and let go with no speed: still a hit.
    await sleep(2500);
    n = (await p.log()).length;
    const fl = await spot("flashlight");
    const ey3 = await p.rect("[data-testid=big-eye]");
    await p.move(fl.x, fl.y);
    await p.press("mousePressed");
    for (let i = 1; i <= 30; i++) await p.move(fl.x + ((ey3.cx - fl.x) * i) / 30, fl.y + ((ey3.cy - fl.y) * i) / 30, 1);
    await sleep(250);
    await p.press("mouseReleased");
    checks.push({ name: "dragged onto the eye: no flinch", pass: !(await sawEye(n, "flinch", 900)) });
    await p.screenshot("after-throw");
    return checks;
  },

  // The black hole (bottom left, class .backpack): drop a thing on it and it
  // spirals in; tap it and things float back out; survives a reload.
  async backpack(p) {
    const checks = [];
    await lightsOn(p);
    await p.evaluate(`localStorage.removeItem("backpack")`);
    const bag = await p.rect(".backpack");
    checks.push({ name: "pinned bottom-left", pass: bag.x < 40 && bag.y > (await p.evaluate("innerHeight")) - 110, detail: bag });
    const count = () => p.evaluate(`(() => { const m = document.querySelector(".backpack").getAttribute("aria-label").match(/(\\d+)/); return m ? Number(m[1]) : 0; })()`);
    // Drag the flashlight onto the black hole.
    const d = await p.rect("[data-floater=flashlight]");
    await p.move(d.cx, d.cy);
    await p.press("mousePressed");
    await p.move((d.cx + bag.cx) / 2, (d.cy + bag.cy) / 2, 12);
    await p.move(bag.cx, bag.cy, 12);
    await sleep(120);
    checks.push({ name: "glows while something hovers over it", pass: await p.evaluate(`document.querySelector(".backpack").classList.contains("is-hot")`) });
    await p.screenshot("bag-hot");
    await p.press("mouseReleased");
    await sleep(800);
    checks.push({ name: "dropping collects it", pass: (await count()) === 1 && (await p.evaluate(`document.querySelector("[data-floater=flashlight]").classList.contains("is-packed")`)) });
    // Scroll: the bag stays put.
    await p.move(640, 300);
    await sleep(600);
    const bagRest = await p.rect(".backpack");
    await p.evaluate(`window.scrollTo({ top: 900, behavior: "instant" })`);
    await sleep(300);
    const bag2 = await p.rect(".backpack");
    checks.push({ name: "stays in the corner when scrolling", pass: Math.abs(bag2.y - bagRest.y) < 2, detail: { bagRest, bag2 } });
    // Open it: the flashlight floats out beside it.
    await p.click(bag2.cx, bag2.cy);
    await sleep(1200);
    const duckOut = await p.rect("[data-floater=flashlight]");
    checks.push({ name: "tapping it lets things float out nearby", pass: duckOut.w > 0 && Math.hypot(duckOut.cx - bag2.cx, duckOut.cy - bag2.cy) < 260, detail: duckOut });
    checks.push({ name: "open, it turns into a white hole", pass: await p.evaluate(`getComputedStyle(document.querySelector(".backpack-hole")).backgroundImage.includes("whitehole")`) });
    await p.screenshot("bag-open");
    await sleep(1200);
    const duckStill = await p.rect("[data-floater=flashlight]");
    checks.push({ name: "they wait there", pass: Math.hypot(duckStill.cx - duckOut.cx, duckStill.cy - duckOut.cy) < 20 });
    // Close it again, reload: still collected.
    await p.click(bag2.cx, bag2.cy);
    await sleep(300);
    await p.evaluate("location.reload()");
    await sleep(2500);
    checks.push({ name: "remembered after a reload", pass: (await count()) === 1 });
    await p.evaluate(`localStorage.removeItem("backpack")`);
    return checks;
  },

  // Objects are spread down the page; the controller starts a game of Pong
  // in the eye.
  async games(p) {
    const checks = [];
    await lightsOn(p);
    const spots = await p.evaluate(`JSON.stringify([...document.querySelectorAll("[data-floater]")].map((el) => [el.dataset.floater, +((el.getBoundingClientRect().top + scrollY) / innerHeight).toFixed(1)]))`);
    const ys = Object.fromEntries(JSON.parse(spots));
    const deep = Object.values(ys).filter((y) => y > 3).length;
    checks.push({ name: "objects spread down the page; the cat waits low", pass: deep >= 3 && ys.cat > 3 && ys.flashlight < 1, detail: ys });

    // Tap the controller (it sits below the hero): the page goes up to the eye and a game starts.
    let n = (await p.log()).length;
    const c = await (async () => {
      await p.evaluate(`document.querySelector("[data-floater=controller]").scrollIntoView({ block: "center", behavior: "instant" })`);
      await sleep(300);
      return p.rect("[data-floater=controller]");
    })();
    await p.click(c.cx, c.cy);
    const trail = [];
    for (let i = 0; i < 8; i++) { await sleep(200); trail.push(await p.evaluate("Math.round(scrollY)")); }
    const eyeBox = await p.rect("[data-testid=big-eye]");
    checks.push({ name: "controller: a game of Pong starts in the eye", pass: (await p.attr("data-eye")) === "game" });
    checks.push({ name: "the page brings the eye into view", pass: eyeBox.y > -eyeBox.h * 0.3 && eyeBox.y + eyeBox.h < 800 + eyeBox.h * 0.3, detail: { eyeBox, trail } });
    for (let i = 0; i < 20; i++) await p.move(eyeBox.x + eyeBox.w * 0.3, eyeBox.y + eyeBox.h * (0.3 + 0.4 * ((i % 5) / 4)), 2);
    await p.screenshot("pong");
    checks.push({ name: "still playing while you move", pass: (await p.attr("data-eye")) === "game" });
    await p.evaluate(`window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))`);
    await sleep(300);
    checks.push({ name: "Esc stops the game", pass: (await p.attr("data-eye")) !== "game" });

    return checks;
  },

  // The sky: pixel stars, still; clicking a link no longer does anything to it.
  async "star-trails"(p) {
    const checks = [];
    await lightsOn(p);
    await p.move(640, 120);
    await sleep(500);
    const rest = await p.skyInk();
    checks.push({ name: "stars are drawn", pass: rest > 0.0003, detail: { rest } });
    await p.screenshot("sky-at-rest");
    const link = await p.rect(".btn-quiet");
    await p.click(link.cx, link.cy);
    await sleep(1200);
    await p.screenshot("after-link-click");
    checks.push({ name: "a link click sets off no effect", pass: !(await p.log()).some((e) => e.attr === "data-warp") });
    return checks;
  },

  // No theme switch: the flashlight is the light. On, it shines at the eye,
  // which screws itself shut, and the page turns light; off, night again.
  async theme(p) {
    const checks = [];
    await lightsOn(p);
    checks.push({ name: "opens dark", pass: (await p.attr("data-theme")) === "dark" });
    checks.push({ name: "no theme switch", pass: !(await p.evaluate(`!!document.querySelector(".ctl-theme")`)) });
    const f = await p.rect("[data-floater=flashlight]");
    await p.click(f.cx, f.cy);
    await sleep(900);
    checks.push({ name: "flashlight on: light mode", pass: (await p.attr("data-theme")) === "light" });
    checks.push({ name: "flashlight on: the eye screws shut", pass: (await p.attr("data-eye")) === "glare" });
    checks.push({ name: "no inversion", pass: !(await p.log()).some((e) => e.attr === "data-blink") });
    await p.screenshot("flashlight-light");
    const f2 = await p.rect("[data-floater=flashlight]");
    await p.click(f2.cx, f2.cy);
    await sleep(900);
    checks.push({ name: "flashlight off: dark again", pass: (await p.attr("data-theme")) === "dark" });
    checks.push({ name: "the flashlight does not spin the sky", pass: !(await p.log()).some((e) => e.attr === "data-warp") });
    await p.screenshot("flashlight-off");
    return checks;
  },
};

// Gets past the dark intro the way a user does: find the eye with the glow.
async function lightsOn(p) {
  if ((await p.attr("data-lit")) === "yes") return;
  const eye = await p.rect("[data-testid=big-eye]");
  await p.move(60, 60);
  await p.move(eye.cx, eye.cy, 20);
  if (!(await p.waitFor(`document.documentElement.dataset.lit === "yes"`, 6000))) throw new Error("could not turn the lights on");
  await sleep(400);
}

// ---------- Run ----------

const names = scenarioArg === "all" ? Object.keys(scenarios) : [scenarioArg];
for (const n of names) if (!scenarios[n]) throw new Error(`unknown scenario ${n}; know: ${Object.keys(scenarios).join(", ")}`);
mkdirSync(OUT, { recursive: true });
const summary = [];
let failed = 0;

for (const name of names) {
  const dir = join(OUT, name);
  mkdirSync(dir, { recursive: true });
  const chrome = await launchChrome(); // a fresh profile per scenario: clean localStorage
  const cdp = await connect(chrome.ws);
  const consoleLines = [];
  cdp.on((m) => {
    if (m.method === "Runtime.consoleAPICalled") consoleLines.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    if (m.method === "Runtime.exceptionThrown") consoleLines.push(`exception: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
  });
  let checks = [];
  try {
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: RECORDER });
    await cdp.send("Page.navigate", { url: URL_ });
    const p = pageApi(cdp, dir);
    if (!(await p.waitFor(`document.readyState === "complete" && !!document.querySelector("canvas.sky")`, 30000))) throw new Error("page did not load");
    await sleep(800); // hydration and the first frames
    checks = await scenarios[name](p);
    writeFileSync(join(dir, "attribute-log.json"), JSON.stringify(await p.log(), null, 2));
  } catch (err) {
    checks.push({ name: "scenario ran", pass: false, detail: String(err?.stack ?? err) });
  } finally {
    const errors = consoleLines.filter((l) => /^(error|exception)/.test(l));
    checks.push({ name: "no console errors", pass: errors.length === 0, detail: errors.slice(0, 5) });
    writeFileSync(join(dir, "console.log"), consoleLines.join("\n"));
    writeFileSync(join(dir, "report.json"), JSON.stringify({ scenario: name, url: URL_, checks }, null, 2));
    cdp.close();
    await chrome.stop();
  }
  for (const c of checks) {
    if (!c.pass) failed++;
    console.log(`${c.pass ? "PASS" : "FAIL"}  ${name} · ${c.name}${c.pass || c.detail === undefined ? "" : `  — ${JSON.stringify(c.detail)}`}`);
  }
  summary.push({ scenario: name, passed: checks.filter((c) => c.pass).length, total: checks.length });
}

writeFileSync(join(OUT, "summary.json"), JSON.stringify(summary, null, 2));
console.log(`\nEvidence: ${OUT}`);
process.exit(failed ? 1 : 0);
