/** Where the cursor goes in a frame, as fractions of the picture: the centre of the thing to click and its size. */
export type HowToTarget = { x: number; y: number; w: number; h: number }

/** One step of a walkthrough: its picture (in `public/howto/<language>-<theme>/`) and what gets clicked next, if anything. */
export type HowToFrame = { file: string; target: HowToTarget | null }

/** The walkthroughs by language, then by story name. */
export type HowToFrames = Record<string, Record<string, HowToFrame[]>>
