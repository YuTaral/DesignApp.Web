import { ITEM_FORM, type ItemForm } from "@/lib/constants"

/** A staircase's colors: the structure (its arch, post and handrail), the top of each step and the riser. */
export type StairPalette = { structure: string; step: string; riser: string }

/**
 * A color made darker, as #RRGGBB.
 * @param color - #RRGGBB.
 * @param factor - How much of each channel stays, 0 to 1.
 */
function darken(color: string, factor: number) {
  const value = parseInt(color.slice(1), 16)
  const channel = (shift: number) => Math.round(((value >> shift) & 0xff) * factor).toString(16).padStart(2, "0")

  return `#${channel(16)}${channel(8)}${channel(0)}`.toUpperCase()
}

/**
 * The colors a staircase is drawn in: its own color for the structure, and its chosen step and riser colors, which
 * start as that color and a darker shade of it.
 * @param item - The staircase.
 */
export function stairPalette(item: { color: string; stairs?: { step: string; riser: string } | null }): StairPalette {
  return { structure: item.color, step: item.stairs?.step ?? item.color, riser: item.stairs?.riser ?? darken(item.color, STAIR_RISER_SHADE) }
}

/** How much of the staircase's color its risers keep when they have none of their own. */
const STAIR_RISER_SHADE = 0.78

/** How high one step rises, in centimetres, before the staircase's height is divided into a whole number of steps. */
const USUAL_RISE = 18

/** How far in from a flight's edge its handrail stands, in centimetres. */
const EDGE = 3

/** A rectangular step or landing, in centimetres from the staircase's middle: `x` across, `y` towards the front. */
export type StairTread = { x: number; y: number; width: number; depth: number; top: number }

/** A step of a spiral staircase: a wedge of the circle between two angles (radians, in the plan's x and y), its top height in centimetres. */
export type StairWedge = { from: number; to: number; top: number }

/** The steps of a staircase and where each one is. */
export type StairLayout = {
  /** How high each step rises. */
  rise: number
  /** The rectangular steps and landings, bottom to top. */
  treads: StairTread[]
  /** The wedges of a spiral staircase, bottom to top; empty for the others. */
  wedges: StairWedge[]
  /** A spiral's outer radius; 0 for the others. */
  radius: number
  /** Each flight's handrail, on its open side: where it starts and ends in centimetres from the middle, and the step heights there. */
  rails: { from: { x: number; y: number; top: number }; to: { x: number; y: number; top: number } }[]
}

/**
 * How many steps a staircase of a height has: as many as keep each rise near the usual one, and never fewer than three.
 * @param height - The staircase's height in centimetres (the floor below to the floor above).
 */
export function stairCount(height: number) {
  return Math.max(3, Math.round(height / USUAL_RISE))
}

/**
 * Where a staircase's steps are. Unturned, the bottom step is at the front (the largest y) and the stairs climb to the
 * back (the smallest y): a straight one runs the whole depth; an L runs up its right side, turns on a square landing in the
 * back right corner and goes left along the back; a U runs up its right half, crosses a landing along the back and comes
 * down its left half to the front; a spiral winds round a post, clockwise seen from above, from the front.
 * @param form - Its form: straight (`Standard`), `LTurn`, `UTurn` or `Spiral`.
 * @param width - Its footprint across, in centimetres.
 * @param depth - Its footprint along, in centimetres.
 * @param height - How high it climbs, in centimetres.
 */
export function stairLayout(form: ItemForm, width: number, depth: number, height: number): StairLayout {
  const count = stairCount(height)
  const rise = height / count
  const treads: StairTread[] = []
  const wedges: StairWedge[] = []
  const rails: StairLayout["rails"] = []
  const front = depth / 2
  const back = -depth / 2

  if (form === ITEM_FORM.Spiral) {
    const sweep = Math.PI * 2 * 0.92
    const turn = sweep / count

    for (let i = 0; i < count; i++) {
      const from = Math.PI / 2 + i * turn

      wedges.push({ from, to: from + turn * 1.04, top: (i + 1) * rise })
    }

    return { rise, treads, wedges, radius: Math.min(width, depth) / 2, rails }
  }

  if (form === ITEM_FORM.LTurn || form === ITEM_FORM.UTurn) {
    const u = form === ITEM_FORM.UTurn
    const flight = u ? width / 2 : Math.min(100, width / 2, depth / 2)
    const lower = Math.floor((count - 1) / 2)
    const upper = count - 1 - lower
    const along = depth - flight
    const right = width / 2 - flight / 2
    const landingY = back + flight / 2

    for (let i = 1; i <= lower; i++) {
      treads.push({ x: right, y: front - (i - 0.5) * (along / lower), width: flight, depth: along / lower, top: i * rise })
    }

    treads.push({ x: u ? 0 : right, y: landingY, width: u ? width : flight, depth: flight, top: (lower + 1) * rise })
    rails.push({ from: { x: right - flight / 2 + EDGE, y: front - along / lower / 2, top: rise }, to: { x: right - flight / 2 + EDGE, y: back + flight + along / lower / 2, top: lower * rise } })

    if (u) {
      const left = -width / 2 + flight / 2

      for (let j = 1; j <= upper; j++) {
        treads.push({ x: left, y: back + flight + (j - 0.5) * (along / upper), width: flight, depth: along / upper, top: (lower + 1 + j) * rise })
      }

      rails.push({ from: { x: left + flight / 2 - EDGE, y: back + flight + along / upper / 2, top: (lower + 2) * rise }, to: { x: left + flight / 2 - EDGE, y: front - along / upper / 2, top: count * rise } })
    } else {
      const length = width - flight

      for (let j = 1; j <= upper; j++) {
        treads.push({ x: width / 2 - flight - (j - 0.5) * (length / upper), y: landingY, width: length / upper, depth: flight, top: (lower + 1 + j) * rise })
      }

      rails.push({ from: { x: width / 2 - flight - length / upper / 2, y: back + flight - EDGE, top: (lower + 2) * rise }, to: { x: -width / 2 + length / upper / 2, y: back + flight - EDGE, top: count * rise } })
    }

    return { rise, treads, wedges, radius: 0, rails }
  }

  const run = depth / count

  for (let i = 1; i <= count; i++) {
    treads.push({ x: 0, y: front - (i - 0.5) * run, width, depth: run, top: i * rise })
  }

  rails.push({ from: { x: -width / 2 + EDGE, y: front - run / 2, top: rise }, to: { x: -width / 2 + EDGE, y: back + run / 2, top: count * rise } })

  return { rise, treads, wedges, radius: 0, rails }
}

/**
 * Where a staircase's stairwell is in the floor above it: the same footprint, in plan centimetres, turned like the staircase.
 * @param item - The staircase: its middle, sides and turn.
 */
export function stairwellOf(item: { x: number; y: number; width: number; depth: number; rotation: number }) {
  const turned = item.rotation % 180 !== 0
  const [width, depth] = turned ? [item.depth, item.width] : [item.width, item.depth]

  return { x: item.x - width / 2, y: item.y - depth / 2, width, depth }
}
