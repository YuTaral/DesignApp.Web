import { contains } from "@/features/builder/room/room-outline"
import type { FloorHole, PlacedRoom } from "@/features/builder/scene/scene-3d"
import { stairwellOf } from "@/features/builder/room/stairs"
import type { OutlinePoint, Plan } from "@/features/builder/types"
import { FLOOR_PLAN, ITEM_SHAPE } from "@/lib/constants"
import type { FloorPlace } from "./types"

/** A rectangle on the floor, in centimetres. */
export type Box = { x: number; y: number; width: number; height: number }

/** What a room's size and outline are read from. */
type Sized = Pick<Plan, "width" | "length" | "outline">

/**
 * The space a room takes on the floor.
 * @param plan - The room.
 * @param place - Where it is.
 */
export function boxOf(plan: Sized, place: FloorPlace): Box {
  const [width, length] = [plan.width * 100, plan.length * 100]
  const sideways = place.turn % 180 !== 0

  return { x: place.x, y: place.y, width: sideways ? length : width, height: sideways ? width : length }
}

/**
 * A point of a room, where it lands on the floor.
 * @param point - In the room's own centimetres.
 * @param plan - The room.
 * @param place - Where the room is.
 */
export function toFloor(point: OutlinePoint, plan: Sized, place: FloorPlace): OutlinePoint {
  const [width, length] = [plan.width * 100, plan.length * 100]
  const turned =
    place.turn === 90
      ? { x: length - point.y, y: point.x }
      : place.turn === 180
        ? { x: width - point.x, y: length - point.y }
        : place.turn === 270
          ? { x: point.y, y: width - point.x }
          : point

  return { x: place.x + turned.x, y: place.y + turned.y }
}

/**
 * A point of the floor, in a room's own centimetres (the opposite of `toFloor`).
 * @param point - On the floor.
 * @param plan - The room.
 * @param place - Where the room is.
 */
export function fromFloor(point: OutlinePoint, plan: Sized, place: FloorPlace): OutlinePoint {
  const [width, length] = [plan.width * 100, plan.length * 100]
  const [x, y] = [point.x - place.x, point.y - place.y]

  return place.turn === 90 ? { x: y, y: length - x } : place.turn === 180 ? { x: width - x, y: length - y } : place.turn === 270 ? { x: width - y, y: x } : { x, y }
}

/**
 * Where the staircases of a floor's rooms rise through the floor above: each one's footprint on the floor.
 * @param rooms - The floor's rooms, each with its place.
 */
export function stairwells(rooms: { plan: Plan; place: FloorPlace }[]): Box[] {
  return rooms.flatMap(({ plan, place }) =>
    plan.items.filter((item) => item.shape === ITEM_SHAPE.Staircase).map((item) => {
      const well = stairwellOf(item)
      const a = toFloor({ x: well.x, y: well.y }, plan, place)
      const b = toFloor({ x: well.x + well.width, y: well.y + well.depth }, plan, place)

      return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) }
    })
  )
}

/**
 * The openings stairwells cut in a room's floor: the part of each inside the room, when the room's outline holds all of it.
 * @param plan - The room.
 * @param place - Where it is.
 * @param wells - The stairwells on the floor, from `stairwells` of the floor below.
 */
export function holesIn(plan: Plan, place: FloorPlace, wells: Box[]): FloorHole[] {
  return wells.flatMap((well) => {
    const a = fromFloor({ x: well.x, y: well.y }, plan, place)
    const b = fromFloor({ x: well.x + well.width, y: well.y + well.height }, plan, place)
    const [left, right] = [Math.max(0, Math.min(a.x, b.x)), Math.min(plan.width * 100, Math.max(a.x, b.x))]
    const [top, bottom] = [Math.max(0, Math.min(a.y, b.y)), Math.min(plan.length * 100, Math.max(a.y, b.y))]
    const inside = right - left > 1 && bottom - top > 1 && [[left, top], [right, top], [left, bottom], [right, bottom]].every(([x, y]) => contains(plan, x, y))

    return inside ? [{ x: left, y: top, width: right - left, depth: bottom - top }] : []
  })
}

/**
 * How high each stacked floor's ground is, in metres: a floor stands on the one below, which is as high as its tallest
 * room (or a usual room's, when it has none) and a slab.
 * @param heights - Each floor's rooms' heights, bottom to top.
 * @returns Each floor's base.
 */
export function stackBases(heights: number[][]): number[] {
  const bases: number[] = []

  heights.reduce((base, rooms) => {
    bases.push(base)

    return base + Math.max(FLOOR_PLAN.emptyHeight, ...rooms) + FLOOR_PLAN.slab
  }, 0)

  return bases
}

/**
 * A room where it stands on the floor, in the 3D view's metres (the floor's y runs along its z).
 * @param room - The room and its place.
 * @param base - How high its floor is above the ground, in metres.
 * @param wells - The stairwells from the floor below, which cut its floor.
 */
export function placedOnFloor({ plan, place }: { plan: Plan; place: FloorPlace }, base = 0, wells: Box[] = []): PlacedRoom {
  const origin = toFloor({ x: 0, y: 0 }, plan, place)
  const holes = holesIn(plan, place, wells)

  return { plan, x: origin.x / 100, z: origin.y / 100, turn: place.turn, ...(base > 0 && { base }), ...(holes.length > 0 && { holes }) }
}

/**
 * The SVG transform that draws a room, in its own centimetres, at its place on the floor (the same as `toFloor`).
 * @param plan - The room.
 * @param place - Where it is.
 */
export function roomTransform(plan: Sized, place: FloorPlace) {
  const origin = toFloor({ x: 0, y: 0 }, plan, place)

  return `translate(${origin.x} ${origin.y}) rotate(${place.turn})`
}

/**
 * The rectangle around every room.
 * @param boxes - The rooms' boxes.
 * @returns The rectangle, or null when there are none.
 */
export function bounds(boxes: Box[]): Box | null {
  if (boxes.length === 0) {
    return null
  }

  const x = Math.min(...boxes.map((b) => b.x))
  const y = Math.min(...boxes.map((b) => b.y))

  return { x, y, width: Math.max(...boxes.map((b) => b.x + b.width)) - x, height: Math.max(...boxes.map((b) => b.y + b.height)) - y }
}

/**
 * How far to shift a position so an edge meets another room's: side by side with a shared wall between them, or in line
 * with it. Without one in reach, the position goes to the grid.
 * @param start - The room's left (or top) edge.
 * @param size - Its width (or height).
 * @param others - The other rooms' left and width (or top and height).
 */
function snapAlong(start: number, size: number, others: [number, number][]) {
  const targets = others.flatMap(([at, length]) => [at + length + FLOOR_PLAN.wallGap, at - FLOOR_PLAN.wallGap - size, at, at + length - size])
  const near = targets.filter((target) => Math.abs(target - start) <= FLOOR_PLAN.snap).sort((a, b) => Math.abs(a - start) - Math.abs(b - start))

  // Whole centimetres: a size in metres times 100 is not always exact.
  return Math.round(near[0] ?? Math.round(start / FLOOR_PLAN.grid) * FLOOR_PLAN.grid)
}

/**
 * Where a dragged room lands: against or in line with its neighbours when close, else on the grid.
 * @param box - The room where it is dragged.
 * @param others - The other rooms' boxes.
 * @returns Its top-left corner.
 */
export function snap(box: Box, others: Box[]): OutlinePoint {
  return {
    x: snapAlong(box.x, box.width, others.map((b) => [b.x, b.width])),
    y: snapAlong(box.y, box.height, others.map((b) => [b.y, b.height])),
  }
}

/**
 * The rooms that overlap another one. Outlines have only square corners, so the grid of all their corners' lines is
 * exact: two rooms overlap when the middle of some cell is inside both.
 * @param rooms - Each room with its place.
 * @returns The overlapping rooms' plan ids.
 */
export function overlapping(rooms: { plan: Sized; place: FloorPlace }[]): Set<string> {
  const outlines = rooms.map(({ plan, place }) => ({ id: place.planId, outline: plan.outline.map((p) => toFloor(p, plan, place)) }))
  const middles = (values: number[]) => {
    const lines = [...new Set(values)].sort((a, b) => a - b)

    return lines.slice(1).map((line, i) => (line + lines[i]) / 2)
  }
  const found = new Set<string>()

  outlines.forEach((a, i) => {
    outlines.slice(i + 1).forEach((b) => {
      const points = [...a.outline, ...b.outline]
      const ys = middles(points.map((p) => p.y))
      const shared = middles(points.map((p) => p.x)).some((x) => ys.some((y) => contains(a, x, y) && contains(b, x, y)))

      if (shared) {
        found.add(a.id)
        found.add(b.id)
      }
    })
  })

  return found
}
