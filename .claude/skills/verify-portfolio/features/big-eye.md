# Big eye

A huge almond eye sits behind the hero heading. Its solid black pupil (one reflection dot) follows the cursor anywhere on the page. It blinks rarely by itself (every 12–22s) and the whole page inverts for the blink; clicks never make it blink. Dragging down on the eye pulls its lid shut, which turns the lights off until the eye is found again with the torch. While the sky spins after a link click, the pupil widens a little.

## Sub-features

- `eye-gaze` pupil follows the pointer left/right/up/down.
- `eye-no-click-blink` clicking does not blink it.
- `eye-blink-invert` its own blink inverts the page (`data-blink="on"`) then restores (slow: scenario `eye-blink`).
- `eye-pull-shut` drag down on the eye past ~70% → `data-lit="no"`, eye stays closed.
- `eye-reopen` find the eye in the dark again → lights on, eye opens.
- `eye-behind-text` the heading draws over the eye and inverts (black on the eye, white on the sky).

## How to get to it (user POV)

- The eye is centred in the first screen; move the mouse anywhere.
- Press on the eye and drag downward to pull it shut.

## Driving it with drive.mjs

Preconditions: baseline; lights on.

- **Gaze.** Move to the far left then far right at the eye's height. The pupil group's `translate(x …)` goes below −40 then above +40; `01-eye-looking-right.png`.
- **No click blink.** Click empty sky at top right; no `data-blink` entries follow in the log.
- **Pull shut.** Press at 30% down the eye, drag 70% of its height down in 15 steps (`02-pulling-lid.png`), release. `data-lit` becomes `no`; `03-shut-dark.png` is black.
- **Reopen.** Move away to (60,60), then back to the eye's centre. `data-lit` returns to `yes`; `04-relit-eye-open.png`.
- **Blink inverts.** `drive.mjs eye-blink` waits up to 26s for `data-blink: on`, screenshots `01-blink-inverted.png` (page inverted) and checks it restores and no two blinks fall within 10s.

## Gotchas

- After a pull, the pointer is still on the eye; the dark intro ignores it until the pointer leaves (1.6× the eye's radius) and returns. Drive the leave-and-return.
- The blink inversion lasts ~0.1s; trust the attribute log for whether it happened, the screenshot only for how it looked.
- Motion paused (`data-motion="paused"`) disables idle blinks and the inversion.
