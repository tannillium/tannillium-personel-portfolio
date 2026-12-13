// Shared, per-frame state between the client components. Plain mutable
// objects: written every frame by one component, read by the others.

export type Mood = "" | "wide" | "happy" | "dizzy" | "flinch" | "listen" | "pulled" | "spicy" | "game";

export const live = {
  // The big eye, written by BigEye.
  ready: false,
  x: 0, // centre, viewport px
  y: 0,
  radius: 60,

  // Something worth looking at right now (a dragged or flying object),
  // written by the floating objects; `until` is a performance.now() time.
  attend: { x: 0, y: 0, until: 0 },
  // A passing feeling set off by an object (coffee, the duck, a spun planet).
  mood: { kind: "" as Mood, until: 0 },
  // The flashlight: where it is (viewport px) and whether it is switched on.
  flash: { x: -999, y: -999, on: false },
  // When the eye was startled awake in the dark (performance.now ms), 0 if not.
  wakeAt: 0,
  // Centres of the floating objects, for idle glances.
  objects: [] as { x: number; y: number }[],
};

// Things you can click. Over these the cursor closes to a dot so you can see
// what is underneath. (Only real links, `a[href]`, set the sky spinning.)
export const LINKS = 'a, button, [role="button"], label, summary, [data-floater]';
