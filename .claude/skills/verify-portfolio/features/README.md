# Portfolio verification map

The maintained source for verifying what a visitor sees and does on the one-page portfolio. Read this index, then use the matching feature file as the recipe.

## Baseline preconditions

- `serve.sh status` reports `OK` for `http://localhost:3000/` served from this repo.
- Google Chrome is installed (or `CHROME_PATH` points at a Chromium build).
- Each scenario starts in a fresh Chrome profile: empty localStorage, so the page opens dark with motion on, dark theme, colour on.
- Viewport 1280×800, fine (mouse) pointer, no reduced-motion preference.

## Driving conventions

- Drive with `node .claude/skills/verify-portfolio/scripts/drive.mjs <scenario>`.
- Pointer input is real CDP mouse events in small steps; never call app functions or set `data-*` switches.
- Read state from `<html>` data attributes, `.cursor` classes, the big eye's pupil transform and `canvas.sky` pixels.

## Proof and skip reporting

- Proof is the screenshot pair (action, result) plus the attribute-log entry for the side effect.
- A passing check on a visual feature still needs its screenshots looked at.
- Report a scenario you could not run with its failing doctor line; do not substitute another scenario.

## Feature entry contract

Each file: H1 and one paragraph, then `Sub-features`, `How to get to it (user POV)`, `Driving it with drive.mjs`, `Gotchas`.

## Features

- [Dark intro](./dark-intro.md) — opens dark, the cursor is a torch, finding the eye turns the lights on.
- [Cursor](./cursor.md) — inverting open eye, closes to a dot over links, blinks on a random click.
- [Big eye](./big-eye.md) — follows the cursor, rare blinks invert the page, pulling it shut turns the lights off.
- [Star trails](./star-trails.md) — a still, realistic sky that plays a long-exposure trail burst when a link is clicked.
- [Theme switch](./theme.md) — Dark/Light toggle, remembered across visits.
