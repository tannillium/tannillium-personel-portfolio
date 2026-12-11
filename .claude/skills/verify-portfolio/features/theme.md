# Theme switch

A Dark/Light switch in the hero's controls flips the whole page between a night sky and an ink-on-paper chart, and the choice is remembered on the next visit.

## Sub-features

- `theme-toggle` clicking `.ctl-theme` flips `data-theme`.
- `theme-persist` the choice is saved as `localStorage.theme`.
- `theme-colour` and `theme-motion` the sibling Colour and Pause motion buttons (not yet scripted).

## How to get to it (user POV)

- The "Dark ◯ Light" switch at the bottom left of the first screen.

## Driving it with drive.mjs

Preconditions: baseline; lights on.

- **Toggle.** Click `.ctl-theme`. `data-theme` becomes `light`; `01-light-theme.png` shows paper, a white eye with an ink rim, dark stars.
- **Persist.** `localStorage.getItem("theme")` is `light`.

## Gotchas

- Each scenario runs in a fresh profile, so persistence across reloads is checked by reading storage, not by reopening the page.
- Colour off turns every star white; motion paused stops trails, idle blinks and the dark intro on next load.
