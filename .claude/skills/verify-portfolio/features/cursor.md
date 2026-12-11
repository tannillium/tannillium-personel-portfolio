# Cursor

With a mouse, the system cursor is replaced by a small disc carrying an eye. It inverts whatever is under it (light on dark areas, dark on light). Over anything clickable it closes into a small dot so the link stays readable; pressing on empty space makes it blink. Its pupil always looks toward the big eye.

## Sub-features

- `cursor-open` an open eye over empty space.
- `cursor-dot` closes to a dot over links, buttons, labels.
- `cursor-blink` blinks on a press that is not on a link (and now and then by itself).
- `cursor-invert` the disc inverts the page beneath it.
- `cursor-gaze` the pupil points at the big eye.

## How to get to it (user POV)

- Move the mouse anywhere on the page after the lights are on.

## Driving it with drive.mjs

Preconditions: baseline; lights on (scenario does this via the eye).

- **Open eye.** Move to (640,160). `.cursor` has class `is-open`; screenshot `01-cursor-open.png`.
- **Dot on link.** Move onto `.nav a[href="#about"]`. `.cursor` loses `is-open`; screenshot `02-cursor-dot-on-link.png` shows "About" readable under a small dot.
- **Blink.** Click at (1100,300), empty sky. The attribute log has a `cursor` entry whose class contains `is-blinking`.

## Gotchas

- The cursor only exists for `(pointer: fine)`; mobile emulation removes it.
- Its own idle blink fires every 2–5s: check for a blink *after* the click's log index, as drive.mjs does.
- Screenshots catch the cursor mid-spring; wait ~300ms after moving before judging its state.
