import { describe, expect, it } from "vitest"

import { rectangle } from "@/features/builder/room/room-outline"
import type { Plan } from "@/features/builder/types"
import { boxOf, fromFloor, holesIn, overlapping, stackBases, stairwells, snap, toFloor } from "./floor-geometry"

const room = { width: 4, length: 3, outline: rectangle(4, 3) }
const place = (planId: string, x: number, y: number, turn = 0) => ({ planId, x, y, turn })

describe("floor geometry", () => {
  it("turns a room within its box", () => {
    expect(boxOf(room, place("a", 10, 20, 90))).toEqual({ x: 10, y: 20, width: 300, height: 400 })
    expect(toFloor({ x: 0, y: 0 }, room, place("a", 0, 0, 90))).toEqual({ x: 300, y: 0 })
    expect(toFloor({ x: 400, y: 300 }, room, place("a", 0, 0, 270))).toEqual({ x: 300, y: 0 })
  })

  it("snaps a room beside its neighbour, leaving the shared wall", () => {
    const neighbour = boxOf(room, place("a", 0, 0))

    expect(snap({ x: 430, y: 8, width: 400, height: 300 }, [neighbour])).toEqual({ x: 414, y: 0 })
    expect(snap({ x: 903, y: 607, width: 400, height: 300 }, [neighbour])).toEqual({ x: 905, y: 605 })
  })

  it("finds only the rooms that share floor", () => {
    const apart = { plan: room, place: place("a", 0, 0) }
    const beside = { plan: room, place: place("b", 414, 0) }
    const over = { plan: room, place: place("c", 700, 100) }

    expect([...overlapping([apart, beside, over])].sort()).toEqual(["b", "c"])
  })

  it("goes back from the floor to the room", () => {
    for (const turn of [0, 90, 180, 270]) {
      const at = { x: 120, y: 80 }

      expect(fromFloor(toFloor(at, room, place("a", 30, 40, turn)), room, place("a", 30, 40, turn))).toEqual(at)
    }
  })

  it("stacks floors by their tallest room and a slab", () => {
    expect(stackBases([[2.5, 3], [2.5], []])).toEqual([0, 3.25, 3.25 + 2.6 + 0.25])
  })

  it("cuts a staircase's stairwell in the floor above, where it stands", () => {
    const below = { ...room, items: [{ shape: "Staircase", x: 100, y: 150, width: 90, depth: 200, rotation: 0 }] } as unknown as Plan
    const wells = stairwells([{ plan: below, place: place("a", 500, 0, 90) }])

    expect(wells).toEqual([{ x: 500 + 300 - 250, y: 55, width: 200, height: 90 }])

    const above = { plan: room, place: place("b", 500, 0) } as { plan: Plan; place: ReturnType<typeof place> }

    expect(holesIn(above.plan, above.place, wells)).toEqual([{ x: 50, y: 55, width: 200, depth: 90 }])
    expect(holesIn(above.plan, above.place, [{ x: 0, y: 0, width: 100, height: 100 }])).toEqual([])
  })
})
