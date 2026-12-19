/** The home page's fixed values (kept apart from `lib/constants.ts` so the page's own look is in one place). */
export const HOME = {
  /** The before/after slider's start and the keyframes of its one-time sweep, in percent from the left. */
  compare: { start: 50, sweep: [50, 80, 20, 50] as number[], sweepSeconds: 3.4, step: 1, bigStep: 10 },
  /**
   * The Redesign section's loop: where the sweep is (0 to 2 brings the new photo in from the top left, 2 to 4 the old
   * one back), when each keyframe comes as a share of the loop, and where it rests with reduced motion. Then its look:
   * half the width of the soft edge between the photos in percent, and how much closer the arriving photo starts.
   */
  diagonal: { keyframes: [0, 0, 2, 2, 4, 4] as number[], times: [0, 0.16, 0.46, 0.7, 0.96, 1] as number[], seconds: 9, still: 1, edge: 2.5, zoom: 0.025 },
  /** How many tiles the gallery mosaic shows: one big and four around it. */
  galleryTiles: 5,
  /** The floor showcase: the starter homes it shows, how many turning pictures each has (30 degrees apart), how long one stays, and how many px of a drag turn one. */
  floor: { homes: ["studio", "oneBed", "twoBed", "family"] as const, frames: 12, frameMs: 900, dragPx: 36 },
  /** The plan-to-photo row's rooms (those with a showcase picture). */
  rooms: ["LivingRoom", "Kitchen", "Bedroom", "Bathroom"] as const,
  /** How many of the newest posts the blog section shows. */
  blogPosts: 3,
} as const
