# Star trails

The background is a still, realistic night sky: temperature-coloured stars with a power-law spread of brightness, depth (far stars small and dim, near ones larger and faster in scroll parallax), a faint Milky Way band, small clusters, doubles, diffraction spikes on the brightest, and occasional shooting stars. Clicking any link (`a[href]`) plays a loading burst like a long-exposure photo: the sky turns rigidly around the big eye for ~2s, each trailing star drawing an arc from where it started, then the trails fade over ~1.5s.

## Sub-features

- `sky-still` no rotation or trails at rest (`data-warp` absent).
- `sky-burst` a link click sets `data-warp="on"` and draws concentric arcs.
- `sky-fade` trails fade back to points within ~3.5s.
- `sky-paused` with motion paused, clicks play no burst.

## How to get to it (user POV)

- Click any link: nav links, "Read more", "Download my resume", socials. The Dark/Light, Colour and Pause buttons do not spin the sky.

## Driving it with drive.mjs

Preconditions: baseline; lights on.

- **At rest.** Hover empty sky; `data-warp` is absent; record the lit-pixel share of `canvas.sky` (`01-sky-at-rest.png`).
- **Burst.** Click `.btn-quiet` ("Read more"). Log gets `data-warp: on`; 1.6s later the lit-pixel share is ≥1.5× the rest value; `02-trails-mid-exposure.png` shows concentric arcs.
- **Fade.** 3.2s later the share is back under 1.25× rest; `03-trails-faded.png`.

## Gotchas

- "Read more" scrolls to #about, so the screenshots show the about section over the trails; that is the real experience.
- Shooting stars can briefly raise the pixel share; the thresholds leave room, but rerun once before calling a fail real.
- Don't use "Say hello" (`mailto:`): in a headed run it opens the mail app.
