import { describe, expect, it } from "vitest"

import type { Plan, PlanItem } from "@/features/builder/types"
import { FLOOR_HOMES, FLOOR_LINKS, FLOOR_STYLES, ITEM_SHAPE } from "@/lib/constants"
import { connectRooms } from "./floor-doors"
import { boxOf } from "./floor-geometry"
import { floorRooms, placesOf } from "./floor-starter"

/** The rooms that need no window of their own. */
const windowless: readonly string[] = ["Bathroom", "Hallway", "Laundry", "WalkInCloset"]

describe("floorRooms", () => {
  it("gives every room of a home the same walls, and tiles only the wet rooms", () => {
    const rooms = floorRooms("oneBed", FLOOR_STYLES.sage, true, "d1")

    expect(rooms.map((room) => room.roomType)).toEqual([...FLOOR_HOMES.oneBed])
    expect(new Set(rooms.map((room) => room.wallColor))).toEqual(new Set([FLOOR_STYLES.sage.wall]))
    expect(rooms.find((room) => room.roomType === "Kitchen")).toMatchObject({ floorType: "Tiles", floorColor: FLOOR_STYLES.sage.tiles })
    expect(rooms.find((room) => room.roomType === "Bedroom")).toMatchObject({ floorType: "Parquet", floorColor: FLOOR_STYLES.sage.floor })
    expect(rooms.every((room) => room.designId === "d1" && room.furnish)).toBe(true)
  })

  it("numbers a room type that comes twice and gives an empty floor no rooms", () => {
    const names = floorRooms("family", FLOOR_STYLES.warm, false, "d1").filter((room) => room.roomType === "Bedroom").map((room) => room.name)

    expect(names).toHaveLength(2)
    expect(new Set(names).size).toBe(2)
    expect(floorRooms("empty", FLOOR_STYLES.warm, true, "d1")).toEqual([])
  })
})

/** A furnished room of a home with the door and window the layout gives it: the door on the left wall, a window on the back wall. */
function roomOf(home: keyof typeof FLOOR_HOMES, index: number): Plan {
  const [type] = [FLOOR_HOMES[home][index]]
  const spec = floorRooms(home, FLOOR_STYLES.warm, true, "d")[index]
  const item = (shape: string, wall: number, x: number): PlanItem => ({ label: shape, shape, x, y: 0, width: 90, depth: 5, height: 200, rotation: 0, color: "#fff", wall, elevation: 0, form: "Rect" } as unknown as PlanItem)

  return { id: `p${index}`, name: spec.name, roomType: type, width: spec.width, length: spec.length, height: 2.6, items: [item(ITEM_SHAPE.Door, 3, 60), item(ITEM_SHAPE.Window, 0, spec.width * 50)] } as unknown as Plan
}

describe.each(["studio", "oneBed", "twoBed", "family"] as const)("a %s floor", (home) => {
  const specs = floorRooms(home, FLOOR_STYLES.warm, true, "d")
  const plans = FLOOR_HOMES[home].map((_, index) => roomOf(home, index))
  const { doors, entry } = FLOOR_LINKS[home]
  const places = placesOf(home, plans.map((_, index) => index))
  const boxes = plans.map((plan, index) => {
    const box = boxOf(plan, { planId: plan.id, ...places[index] })

    return { x: box.x, y: box.y, width: Math.round(box.width), height: Math.round(box.height) }
  })
  const overlap = (a: (typeof boxes)[number], b: (typeof boxes)[number]) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const overlapY = (a: (typeof boxes)[number], b: (typeof boxes)[number]) => Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  const changed = connectRooms(plans.map((plan, index) => ({ plan, place: { planId: plan.id, ...places[index] } })), doors, entry)

  it("keeps each room's size from the template", () => {
    expect(specs.map((spec) => [spec.width, spec.length])).toEqual(plans.map((plan) => [plan.width, plan.length]))
  })

  it("does not overlap rooms", () => {
    const hit = boxes.some((a, i) => boxes.some((b, j) => i < j && overlap(a, b) > 0 && overlapY(a, b) > 0))

    expect(hit).toBe(false)
  })

  it("gives every room a door, and the entry its front door too", () => {
    const doorsIn = (index: number) => (changed.get(index) ?? plans[index].items).filter((item) => item.shape === ITEM_SHAPE.Door).length

    expect(plans.every((_, index) => doorsIn(index) >= 1)).toBe(true)
    expect(doorsIn(entry)).toBeGreaterThanOrEqual(FLOOR_HOMES[home].length > 2 ? 2 : 1)
  })

  it("gives every wanted pair of rooms a wall to share for a door", () => {
    const touching = (a: number, b: number) => {
      const [p, q] = [boxes[a], boxes[b]]

      return ((p.x + p.width === q.x || q.x + q.width === p.x) && overlapY(p, q) >= 110) || ((p.y + p.height === q.y || q.y + q.height === p.y) && overlap(p, q) >= 110)
    }

    expect(doors.filter(([a, b]) => !touching(a, b))).toEqual([])
  })

  it("keeps the back wall of every room that needs a window facing outside", () => {
    const blind = plans.filter((plan, index) => {
      const [box, turn] = [boxes[index], places[index].turn]

      if (windowless.includes(plan.roomType)) {
        return false
      }

      return boxes.some((other, at) => {
        if (at === index) {
          return false
        }

        const [x, y] = [overlap(box, other), overlapY(box, other)]

        return (turn === 0 && other.y + other.height === box.y && x > 0) || (turn === 180 && box.y + box.height === other.y && x > 0) || (turn === 90 && box.x + box.width === other.x && y > 0) || (turn === 270 && other.x + other.width === box.x && y > 0)
      })
    })

    expect(blind.map((plan) => plan.name)).toEqual([])
  })

  it("puts a hallway in the middle of the floor, its far end at the bottom", () => {
    if (!(FLOOR_HOMES[home] as readonly string[]).includes("Hallway")) {
      return
    }

    const [left, right, bottom] = [Math.min(...boxes.map((b) => b.x)), Math.max(...boxes.map((b) => b.x + b.width)), Math.max(...boxes.map((b) => b.y + b.height))]
    const hall = boxes[entry]

    expect(hall.y + hall.height).toBe(bottom)
    expect(Math.abs(hall.x + hall.width / 2 - (left + right) / 2)).toBeLessThanOrEqual((right - left) * 0.15)
  })
})

describe("the one-bedroom apartment", () => {
  it("opens the bathroom from the bedroom as well as the hallway", () => {
    const [bedroom, bathroom] = [2, 3]
    const plans = FLOOR_HOMES.oneBed.map((_, index) => roomOf("oneBed", index))
    const { doors, entry } = FLOOR_LINKS.oneBed
    const places = placesOf("oneBed", plans.map((_, index) => index))
    const changed = connectRooms(plans.map((plan, index) => ({ plan, place: { planId: plan.id, ...places[index] } })), doors, entry)

    expect(changed.get(bathroom)?.filter((item) => item.shape === ITEM_SHAPE.Door).length).toBeGreaterThanOrEqual(2)
    expect(changed.get(bedroom)?.filter((item) => item.shape === ITEM_SHAPE.Door).length).toBeGreaterThanOrEqual(2)
  })
})
