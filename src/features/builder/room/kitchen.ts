import { KITCHEN, KITCHEN_LOWER, KITCHEN_MIDDLE, KITCHEN_UPPER, type KitchenLower } from "@/lib/constants"
import type { KitchenColumn, KitchenLayout, KitchenWallStyle } from "../types"

/**
 * Whether a floor choice is a tall module (a fridge, a pantry, an oven tower): it fills the whole height, so nothing
 * sits on its worktop or hangs above it.
 * @param lower - What stands on the floor.
 */
export function isTallLower(lower: KitchenLower) {
  return KITCHEN.tall.includes(lower)
}

/**
 * A module with what its floor choice allows: a tall one has nothing in the middle or above, the API's rule.
 * @param column - The module.
 */
export function tidyColumn(column: KitchenColumn): KitchenColumn {
  if (isTallLower(column.lower)) {
    return { ...column, middle: KITCHEN_MIDDLE.None, upper: KITCHEN_UPPER.None, upper2: KITCHEN_UPPER.None, upperStyle: undefined, upper2Style: undefined }
  }

  // Nothing stands on a hob.
  if (column.lower === KITCHEN_LOWER.Hob && column.middle !== KITCHEN_MIDDLE.None) {
    return tidyColumn({ ...column, middle: KITCHEN_MIDDLE.None })
  }

  // A second row stands on cabinets or shelves, not on a hood or nothing.
  const stacked = column.upper === KITCHEN_UPPER.Cabinet || column.upper === KITCHEN_UPPER.GlassCabinet || column.upper === KITCHEN_UPPER.OpenShelves

  return stacked || !column.upper2 || column.upper2 === KITCHEN_UPPER.None ? column : { ...column, upper2: KITCHEN_UPPER.None, upper2Style: undefined }
}

/**
 * A row's style with a change, its height kept at 0 (automatic) or inside the API's limits.
 * @param style - The row's style now, if it has one.
 * @param change - What changes.
 */
export function withRowStyle(style: KitchenWallStyle | undefined, change: Partial<KitchenWallStyle>): KitchenWallStyle {
  const next = { height: 0, ...style, ...change }
  const height = next.height <= 0 ? 0 : Math.min(KITCHEN.maxRow, Math.max(KITCHEN.minRow, Math.round(next.height)))

  return { ...next, height }
}

/**
 * How wide the modules are together, in cm: the width the kitchen takes.
 * @param layout - The modules.
 */
export function kitchenWidth(layout: KitchenLayout) {
  return layout.columns.reduce((sum, column) => sum + column.width, 0)
}

/**
 * The widths a kitchen's modules can add up to, in cm: every module between the API's smallest and largest.
 * @param count - How many modules.
 */
export function kitchenRange(count: number) {
  return { min: count * KITCHEN.minModule, max: count * KITCHEN.maxModule }
}

/**
 * The modules stretched or shrunk to fill a width exactly, in whole centimetres, each module staying inside the API's limits
 * (a module that hits a limit holds there and the rest share what is left). A width outside what the modules can add up to
 * is brought inside it.
 * @param layout - The modules.
 * @param width - The width to fill, in cm.
 */
export function fitKitchen(layout: KitchenLayout, width: number): KitchenLayout {
  const { min, max } = kitchenRange(layout.columns.length)
  const target = Math.min(max, Math.max(min, Math.round(width)))
  const share = layout.columns.map((column) => Math.max(1, column.width))
  const fixed = new Map<number, number>()
  const bound = (value: number) => Math.min(KITCHEN.maxModule, Math.max(KITCHEN.minModule, value))

  for (let pass = 0; pass <= layout.columns.length; pass++) {
    const left = target - [...fixed.values()].reduce((sum, value) => sum + value, 0)
    const free = share.map((_, index) => index).filter((index) => !fixed.has(index))
    const weight = free.reduce((sum, index) => sum + share[index], 0)
    const wanted = new Map(free.map((index) => [index, (share[index] * left) / weight]))
    const excess = [...wanted].reduce((sum, [, value]) => sum + (bound(value) - value), 0)
    const broken = [...wanted].filter(([, value]) => (excess > 0 ? value < KITCHEN.minModule : excess < 0 ? value > KITCHEN.maxModule : false))

    if (broken.length === 0) {
      wanted.forEach((value, index) => fixed.set(index, value))

      break
    }

    broken.forEach(([index, value]) => fixed.set(index, bound(value)))
  }

  const exact = layout.columns.map((_, index) => bound(fixed.get(index) ?? KITCHEN.minModule))
  const whole = exact.map((value) => Math.floor(value))
  let spare = target - whole.reduce((sum, value) => sum + value, 0)
  const order = exact.map((_, index) => index).sort((a, b) => exact[b] - whole[b] - (exact[a] - whole[a]))

  for (let turn = 0; spare !== 0 && turn < 4 * order.length; turn++) {
    const index = order[turn % order.length]
    const step = spare > 0 ? 1 : -1

    if (whole[index] + step >= KITCHEN.minModule && whole[index] + step <= KITCHEN.maxModule) {
      whole[index] += step
      spare -= step
    }
  }

  return { ...layout, columns: layout.columns.map((column, index) => ({ ...column, width: whole[index] })) }
}

/**
 * The starting modules of a run of a length: a short run has a base cabinet, a sink and a hob under a hood, a longer one
 * a fridge, drawers, a sink, a dishwasher and a hob, the longest an oven tower and one more cabinet too.
 * @param width - The run's width, in cm.
 */
export function defaultKitchen(width: number): KitchenLayout {
  const start = KITCHEN.starts.find((option) => width <= option.upTo) ?? KITCHEN.starts[KITCHEN.starts.length - 1]
  const columns = start.modules.map(([lower, upper]) => tidyColumn({ width: KITCHEN.newModule, lower, middle: KITCHEN_MIDDLE.None, upper }))

  return fitKitchen({ columns }, width)
}

/**
 * Changes the selected modules individually, keeping their widths and combinations inside the API's limits.
 * @param layout - The modules.
 * @param selected - The module indexes to edit.
 * @param change - The fields to change for each module.
 */
export function withKitchenColumns(layout: KitchenLayout, selected: readonly number[], change: (column: KitchenColumn) => Partial<KitchenColumn>): KitchenLayout {
  const columns = layout.columns.map((column, at) => {
    if (!selected.includes(at)) {
      return column
    }

    const changed = tidyColumn({ ...column, ...change(column) })

    return { ...changed, width: Math.min(KITCHEN.maxModule, Math.max(KITCHEN.minModule, Math.round(changed.width))) }
  })

  return { ...layout, columns }
}

/**
 * A short description of a kitchen's modules for lists and summaries: how many, and its appliances.
 * @param layout - The modules.
 */
export function kitchenSummary(layout: KitchenLayout) {
  const count = layout.columns.length
  const sinks = layout.columns.filter((column) => column.lower === KITCHEN_LOWER.Sink).length
  const hobs = layout.columns.filter((column) => column.lower === KITCHEN_LOWER.Hob).length

  return `${count} module${count === 1 ? "" : "s"}${sinks ? `, ${sinks} sink${sinks === 1 ? "" : "s"}` : ""}${hobs ? `, ${hobs} hob${hobs === 1 ? "" : "s"}` : ""}`
}

/**
 * How high the wall cabinets can be in a kitchen of a height: from where they start to just under its top, in cm.
 * @param height - The kitchen's height, in cm.
 */
export function wallSpace(height: number) {
  const { upperBottom, upperGap } = KITCHEN.scene

  return Math.max(0, Math.round(height - (upperBottom + upperGap) * 100))
}

/**
 * The heights of a module's one or two rows of wall cabinets, in metres: a row set to a height keeps it
 * if both fit, else the two shrink together to fill the space; a row left automatic takes what the other leaves (the first
 * takes its share of the space when both are automatic). A second row that would be too low is left out.
 * @param space - The room for the rows, from the cabinets' bottom to the top, in metres.
 * @param stacked - Whether there is a second row.
 * @param want1 - The first row's set height in cm; 0 or missing for automatic.
 * @param want2 - The second row's set height in cm; 0 or missing for automatic.
 */
export function wallRows(space: number, stacked: boolean, want1 = 0, want2 = 0) {
  const { rowGap, minRow, firstShare } = KITCHEN.scene
  const [gap, least] = [rowGap, minRow]
  const [one, two] = [want1 / 100, want2 / 100]

  if (!stacked || space < 2 * least + gap) {
    return { first: one > 0 ? Math.min(one, space) : space, second: 0 }
  }

  const room = space - gap

  if (one > 0 && two > 0) {
    const scale = Math.min(1, room / (one + two))

    return { first: Math.max(least, one * scale), second: Math.max(least, two * scale) }
  }

  if (one > 0) {
    const first = Math.min(one, room - least)

    return { first, second: room - first }
  }

  if (two > 0) {
    const second = Math.min(two, room - least)

    return { first: room - second, second }
  }

  return { first: room * firstShare, second: room * (1 - firstShare) }
}
