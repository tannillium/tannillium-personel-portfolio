# Dark intro

On a first visit with a mouse, the page opens black. The cursor carries a torch that reveals a circle of the page; reaching the big eye (or clicking, pressing a key, or wandering long enough) brings the lights up over about 1.7 seconds.

## Sub-features

- `dark-open` the page opens with `data-lit="no"` and the hint "Find the eye to turn on the lights".
- `dark-torch` the pointer reveals a circle around itself.
- `dark-find` reaching the big eye turns the lights on.
- `dark-reveal-speed` the reveal takes ~1.7s from reaching the eye.
- `dark-skip` a click elsewhere or any key also turns the lights on.

## How to get to it (user POV)

- Open the page fresh with a mouse (touch devices and paused motion skip it).
- Pull the big eye shut (see big-eye.md): the same dark returns.

## Driving it with drive.mjs

Preconditions: baseline; fresh profile.

- **Open.** Load the page. `drive.mjs dark-intro` checks `data-lit` is `no` and `.dark-hint` is displayed. Screenshot `01-dark-torch.png` shows black with a lit circle at the pointer.
- **Find.** Move the pointer onto `[data-testid=big-eye]`. The log gets `data-lit: yes`; screenshots `02-lights-coming-on.png` (mid-reveal) and `03-lit.png`.
- **Speed.** The check `reveal takes ~1.7s` compares the log time of `data-lit: yes` with the moment the pointer arrived (1.4–2.4s accepted).
- **Skip (manual).** In a fresh run, `p.click(100,100)` anywhere instead of finding the eye; `data-lit` becomes `yes`.

## Gotchas

- Saved `motion: paused` in localStorage skips the intro entirely: always use a fresh profile.
- `lightsOn()` in drive.mjs is the user path other scenarios use to get past the dark; keep it pointer-based.
- The torch eases toward the pointer, so the reveal starts a few frames after arrival; measured ~1.5s from pointer arrival.
