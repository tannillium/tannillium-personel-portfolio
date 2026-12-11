---
name: verify-portfolio
description: Drive the one-page portfolio (Next.js web UI at http://localhost:3000) in a throwaway headless Chrome with real mouse input and capture proof — dark intro (find the sleeping eye), hand cursor, the big tracking eye (pull-to-shut), pixel floating objects and their eye reactions, the corner black hole that collects them, the flashlight that turns the page light, click-to-load star trails. Use after any change to app/components/*, app/globals.css or app/layout.tsx, or whenever asked to confirm the page behaves.
---

# Verify the portfolio

The product is a single page (`app/page.tsx`) whose behaviour is almost all
pointer-driven canvas and SVG animation. Unit tests cannot see it; this skill
drives the real page with real mouse events and records what changed.

Harness: `scripts/drive.mjs`, a dependency-free Node script (Node 22+, built-in
`WebSocket`) that starts its own headless Google Chrome over the DevTools
protocol. No npm installs, no downloads. `scripts/serve.sh` manages the dev server.

Paths below are relative to the repo root.

## Launch

```bash
.claude/skills/verify-portfolio/scripts/serve.sh up
```

- Prints `REUSING` when a healthy portfolio is already on :3000 (usually the
  user's own `npm run dev`, or the desktop app's preview). Reuse it: Next.js
  will not run two `next dev` in one checkout, and driving the page is
  read-only (no server state; each drive uses its own Chrome profile, so the
  user's localStorage is untouched).
- Prints `STARTED: pid N` when it had to start one (log in `.verify/server.log`).
  Ready means the page's `<title>` contains `Software engineer, third year`.
- `BLOCKED` means :3000 is held by something that is not this app. Stop and
  report; or run with `PORT=3100` for `serve.sh` and `--url http://localhost:3100/` for the driver.

## Doctor

Run first, and again whenever anything looks off:

```bash
.claude/skills/verify-portfolio/scripts/serve.sh status
```

`OK` names the listener pid, its working directory (must be this repo) and
whether serve.sh started it. `DOWN`/`WRONG` → do not drive; fix or report.
Also confirm Chrome exists: `ls "/Applications/Google Chrome.app"` (override with `CHROME_PATH`).

## Drive

```bash
node .claude/skills/verify-portfolio/scripts/drive.mjs all           # ~45s
node .claude/skills/verify-portfolio/scripts/drive.mjs big-eye       # one scenario
node .claude/skills/verify-portfolio/scripts/drive.mjs cursor --headed   # watch it
```

Scenarios: `dark-intro` (find the sleeping eye), `cursor` (hand: open, point,
grab), `big-eye` (follows, pulled shut turns the lights off, never inverts),
`floaters` (each pixel object's click and the eye's reaction, chilli → red eye),
`backpack` (the corner black hole, class `.backpack`: drop to collect, tap to
let things out, remembered), `star-trails`, `theme` (no switch: the flashlight
turns the page light and screws the eye shut). Each runs in a fresh Chrome profile at 1280×800,
prints `PASS`/`FAIL` per check, and exits non-zero on any failure.

How it drives (reuse these when adding checks):
- Input is `Input.dispatchMouseEvent` (`mouseMoved` in small steps, `mousePressed`/`mouseReleased`),
  so the page sees genuine `pointermove`/`pointerdown` with `pointerType: "mouse"`.
- State is read, never written: `<html data-lit|data-warp|data-theme|data-eye|data-grab|data-spice>`,
  the `.cursor` element's classes, the big eye's pupil group `transform`,
  and the share of lit pixels on `canvas.sky`.
- A recorder injected before the app's scripts logs every change to those
  attributes with `performance.now()` timestamps (`window.__verify.log`), so
  short events (a 0.2s blink) are caught even between screenshots.

Stable handles: `[data-floater=<kind>]` (flashlight, plane, ball, cat, chilli,
duck, coffee, satellite), `.backpack` (its aria-label carries the count), `[data-testid=big-eye]`, `.big-eye-pupil`, `.cursor`,
`.darkness`, `.dark-hint`, `canvas.sky`, `.nav a[href="#about"]`, `.btn-quiet`
("Read more"), `.btn-primary` ("Say hello", a `mailto:` — never click it in a
headed run, it opens the mail app), `.ctl-theme`.

## Evidence

Every run writes to `.verify/evidence/<ISO-timestamp>/` (git-ignored):

- `<scenario>/NN-<step>.png` — screenshots of the action and the resulting state
- `<scenario>/attribute-log.json` — timestamped attribute changes (the side effects)
- `<scenario>/console.log` — page console and exceptions
- `<scenario>/report.json` and `summary.json` — every check with pass/fail and detail

Proof standard: drive the user path (move, press, drag, click), not setters.
Never set `data-lit`/`data-theme` yourself to "get past" a step; `drive.mjs`
gets past the dark intro by walking the pointer onto the eye, like a user.
A visual change needs a screenshot looked at, not only a passing check:
open the PNGs for the scenario you touched.

## Cleanup

```bash
.claude/skills/verify-portfolio/scripts/serve.sh down
```

Stops the dev server only if `serve.sh up` started it (pid in
`.verify/server.pid`); a reused server is left running. Each drive already
kills the Chrome it launched and deletes its temporary profile. Evidence in
`.verify/evidence/` is never deleted by cleanup; remove old runs by hand if wanted.

## Feature map

`features/README.md` indexes one recipe per user-facing feature. When a change
touches a feature, run its scenario; when a feature is added, add a file there
and a scenario in `drive.mjs`.
