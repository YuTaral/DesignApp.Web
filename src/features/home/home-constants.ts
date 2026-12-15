/** The home page's fixed values (kept apart from `lib/constants.ts` so the page's own look is in one place). */
export const HOME = {
  /** The before/after slider's start and the keyframes of its one-time sweep, in percent from the left. */
  compare: { start: 50, sweep: [50, 80, 20, 50] as number[], sweepSeconds: 3.4, step: 1, bigStep: 10 },
  /** How many tiles the gallery mosaic shows: one big and four around it. */
  galleryTiles: 5,
  /** How many of the newest posts the blog section shows. */
  blogPosts: 3,
} as const
