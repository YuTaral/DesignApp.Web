/** The home page's fixed values (kept apart from `lib/constants.ts` so the page's own look is in one place). */
export const HOME = {
  /** The before/after slider's start and the keyframes of its one-time sweep, in percent from the left. */
  compare: { start: 50, sweep: [50, 80, 20, 50] as number[], sweepSeconds: 3.4, step: 1, bigStep: 10 },
  /** How long a number takes to count up, in seconds. */
  countSeconds: 1.1,
  /** The room cards under the hero: sample-house room ids, in order (a missing one is skipped). */
  roomCardIds: ["living-room", "kitchen", "bedroom", "bathroom", "dining-room"] as string[],
  /** How many tiles the gallery mosaic shows: one big and four around it. */
  galleryTiles: 5,
  /** How many rooms the carousel shows. */
  carouselCount: 12,
  /** The share of the carousel's visible width one arrow press scrolls. */
  carouselScroll: 0.85,
} as const
