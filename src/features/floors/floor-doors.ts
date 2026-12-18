import type { Plan, PlanItem } from "@/features/builder/types"
import { isCeilingLight } from "@/features/builder/room/lights"
import { FLOOR_FIT, ITEM_SHAPE } from "@/lib/constants"
import { toFloor } from "./floor-geometry"
import type { FloorPlace } from "./types"

/** A room and where it is on the floor. */
export type PlacedPlan = { plan: Plan; place: FloorPlace }

type Point = { x: number; y: number }
type Segment = { a: Point; b: Point }

/** The walls' numbers, as the API numbers them: back, right, front, left. */
const WALLS = [0, 1, 2, 3] as const

/** A wall's two ends in the room's own centimetres: its start (where "along" is 0, the left end seen from inside) and its end. */
function wallEnds(plan: Plan, wall: number): [Point, Point] {
  const [w, l] = [plan.width * 100, plan.length * 100]

  return [
    [{ x: 0, y: 0 }, { x: w, y: 0 }],
    [{ x: w, y: 0 }, { x: w, y: l }],
    [{ x: w, y: l }, { x: 0, y: l }],
    [{ x: 0, y: l }, { x: 0, y: 0 }],
  ][wall] as [Point, Point]
}

/** A wall's ends on the floor. */
function wallOnFloor({ plan, place }: PlacedPlan, wall: number): Segment {
  const [a, b] = wallEnds(plan, wall)

  return { a: toFloor(a, plan, place), b: toFloor(b, plan, place) }
}

/** How far a floor point along a wall is from the wall's start, in centimetres. */
function alongOf(segment: Segment, point: Point): number {
  const length = Math.hypot(segment.b.x - segment.a.x, segment.b.y - segment.a.y)

  return ((point.x - segment.a.x) * (segment.b.x - segment.a.x) + (point.y - segment.a.y) * (segment.b.y - segment.a.y)) / length
}

/** The floor point at a distance along a wall from its start. */
function pointAlong(segment: Segment, along: number): Point {
  const length = Math.hypot(segment.b.x - segment.a.x, segment.b.y - segment.a.y)

  return { x: segment.a.x + ((segment.b.x - segment.a.x) * along) / length, y: segment.a.y + ((segment.b.y - segment.a.y) * along) / length }
}

/** The stretch of floor where one wall of a room lies against one of another, longer than `least`; null for none. */
function sharedStretch(first: Segment, second: Segment, least: number): Segment | null {
  const flat = (s: Segment) => Math.abs(s.a.y - s.b.y) < 1
  const upright = (s: Segment) => Math.abs(s.a.x - s.b.x) < 1

  if (flat(first) && flat(second) && Math.abs(first.a.y - second.a.y) < 1) {
    const [lo, hi] = [Math.max(Math.min(first.a.x, first.b.x), Math.min(second.a.x, second.b.x)), Math.min(Math.max(first.a.x, first.b.x), Math.max(second.a.x, second.b.x))]

    return hi - lo >= least ? { a: { x: lo, y: first.a.y }, b: { x: hi, y: first.a.y } } : null
  }

  if (upright(first) && upright(second) && Math.abs(first.a.x - second.a.x) < 1) {
    const [lo, hi] = [Math.max(Math.min(first.a.y, first.b.y), Math.min(second.a.y, second.b.y)), Math.min(Math.max(first.a.y, first.b.y), Math.max(second.a.y, second.b.y))]

    return hi - lo >= least ? { a: { x: first.a.x, y: lo }, b: { x: first.a.x, y: hi } } : null
  }

  return null
}

/** The floor a door at this spot swings over, in the room's own centimetres, as left, top, right, bottom. */
function swing(plan: Plan, wall: number, along: number, width: number): [number, number, number, number] {
  const [w, l, half, depth] = [plan.width * 100, plan.length * 100, width / 2 + 5, FLOOR_FIT.swing]

  return [
    [along - half, 0, along + half, depth],
    [w - depth, along - half, w, along + half],
    [w - along - half, l - depth, w - along + half, l],
    [0, l - along - half, depth, l - along + half],
  ][wall] as [number, number, number, number]
}

/** The objects a door of this width at this spot would meet: things on the floor in its swing and things on the wall beside it. */
function blockers(plan: Plan, wall: number, along: number, width: number): number[] {
  const [left, top, right, bottom] = swing(plan, wall, along, width)

  return plan.items.flatMap((item, index) => {
    if (item.wall != null) {
      return item.wall === wall && Math.abs(item.x - along) < width / 2 + 5 + item.width / 2 ? [index] : []
    }

    if (item.shape === ITEM_SHAPE.Rug || item.shape === ITEM_SHAPE.FloorZone || item.shape === ITEM_SHAPE.WallZone || isCeilingLight(item.shape) || item.height < 10) {
      return []
    }

    const sideways = item.rotation % 180 !== 0
    const [w, d] = sideways ? [item.depth, item.width] : [item.width, item.depth]
    const hit = item.x - w / 2 < right && item.x + w / 2 > left && item.y - d / 2 < bottom && item.y + d / 2 > top

    return hit ? [index] : []
  })
}

/** The shared walls of a room with the others: each with its wall, the stretch of it along the wall, and the room next to it. */
function neighbours(rooms: PlacedPlan[], index: number, least: number) {
  const mine = rooms[index]

  return WALLS.flatMap((wall) => {
    const own = wallOnFloor(mine, wall)

    return rooms.flatMap((other, at) => {
      return at === index ? [] : WALLS.flatMap((theirs) => {
        const stretch = sharedStretch(own, wallOnFloor(other, theirs), least)

        return stretch ? [{ wall, from: alongOf(own, stretch.a), to: alongOf(own, stretch.b), other: at, theirs, stretch }] : []
      })
    })
  })
}

/**
 * Makes the rooms of a floor connect: takes out each room's own door and the windows that now look into another room,
 * then puts a door in both rooms of every wanted pair, on their shared wall, where the furniture leaves the most room
 * (moving the little that is in the way), and the front door on an outer wall of the entry room. A room that no wanted
 * pair reaches gets a door to the neighbour it shares the longest wall with.
 * @param rooms - The rooms with their places (their plans are not changed).
 * @param doors - The wanted pairs, by place in `rooms`.
 * @param entry - The room with the front door.
 * @returns The rooms with new items, for the plans whose items changed (all others are missing).
 */
export function connectRooms(rooms: PlacedPlan[], doors: readonly (readonly [number, number])[], entry: number): Map<number, PlanItem[]> {
  const proto = rooms.flatMap(({ plan }) => plan.items.filter((item) => item.shape === ITEM_SHAPE.Door))[0]
  const items = rooms.map(({ plan }) => [...plan.items])

  if (!proto) {
    return new Map()
  }

  const touched = new Set<number>()
  const view = (index: number): PlacedPlan => ({ place: rooms[index].place, plan: { ...rooms[index].plan, items: items[index] } })

  // The rooms' own doors go; windows that look into another room go.
  rooms.forEach((_, index) => {
    const walls = neighbours(rooms, index, 1)

    items[index] = items[index].filter((item) => {
      const door = item.shape === ITEM_SHAPE.Door
      const blind = item.shape === ITEM_SHAPE.Window && walls.some(({ wall, from, to }) => wall === item.wall && item.x + item.width / 2 > Math.min(from, to) && item.x - item.width / 2 < Math.max(from, to))

      return !door && !blind
    })

    touched.add(index)
  })

  /** Puts a door in a room at an along spot of a wall, moving what is in its way off the plan. */
  const open = (index: number, wall: number, along: number) => {
    const hit = new Set(blockers(view(index).plan, wall, along, proto.width))

    items[index] = items[index].filter((_, at) => !hit.has(at))
    items[index].unshift({ ...proto, x: along, y: 0, rotation: 0, wall, elevation: 0 })
  }

  /** The best spot for a door between two rooms on a stretch: free in both, and near the middle. */
  const connect = (a: number, b: number) => {
    const link = neighbours(rooms, a, FLOOR_FIT.minShared).find((n) => n.other === b)

    if (!link) {
      return false
    }

    const [first, second] = [Math.min(link.from, link.to), Math.max(link.from, link.to)]
    const half = proto.width / 2 + FLOOR_FIT.doorEdge
    const middle = (first + second) / 2
    const mine = wallOnFloor(rooms[a], link.wall)
    const theirs = wallOnFloor(rooms[b], link.theirs)
    let best: { cost: number; along: number } | null = null

    for (let along = first + half; along <= second - half + 0.01; along += FLOOR_FIT.step) {
      const point = pointAlong(mine, along)
      const there = alongOf(theirs, point)
      const cost = blockers(view(a).plan, link.wall, along, proto.width).length + blockers(view(b).plan, link.theirs, there, proto.width).length + Math.abs(along - middle) / 1000

      if (!best || cost < best.cost) {
        best = { cost, along }
      }
    }

    if (!best) {
      return false
    }

    const point = pointAlong(mine, best.along)

    open(a, link.wall, best.along)
    open(b, link.theirs, alongOf(theirs, point))

    return true
  }

  const joined = new Set<number>()

  for (const [a, b] of doors) {
    if (connect(a, b)) {
      joined.add(a)
      joined.add(b)
    }
  }

  // A room no wanted door reached opens onto the neighbour it shares the longest wall with.
  rooms.forEach((_, index) => {
    if (joined.has(index)) {
      return
    }

    const next = neighbours(rooms, index, FLOOR_FIT.minShared).sort((x, y) => Math.abs(y.to - y.from) - Math.abs(x.to - x.from))[0]

    if (next && connect(index, next.other)) {
      joined.add(index)
    }
  })

  // The front door: an outer wall of the entry room, at the spot with the least in its way.
  const inside = neighbours(rooms, entry, 1)
  let front: { cost: number; wall: number; along: number } | null = null

  for (const wall of WALLS) {
    const [start, end] = wallEnds(rooms[entry].plan, wall)
    const length = Math.hypot(end.x - start.x, end.y - start.y)
    const half = proto.width / 2 + FLOOR_FIT.doorEdge

    for (let along = half; along <= length - half; along += FLOOR_FIT.step) {
      const covered = inside.some((n) => n.wall === wall && along + half > Math.min(n.from, n.to) && along - half < Math.max(n.from, n.to))
      const cost = covered ? Infinity : blockers(view(entry).plan, wall, along, proto.width).length + (wall === 2 ? 0 : 0.5) + Math.abs(along - length / 2) / 1000

      if (cost < Infinity && (!front || cost < front.cost)) {
        front = { cost, wall, along }
      }
    }
  }

  if (front) {
    open(entry, front.wall, front.along)
  }

  return new Map([...touched].map((index) => [index, items[index]]))
}
