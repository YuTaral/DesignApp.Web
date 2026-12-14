import { describe, expect, it } from "vitest"

import { rectangle } from "@/features/builder/room/room-outline"
import { boxOf, overlapping, snap, toFloor } from "./floor-geometry"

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
})
