import { describe, expect, it } from "vitest"

import { BUILDER, FLOOR_TYPE, ROOM_TYPE } from "@/lib/constants"
import { starterRoom } from "./starter-room"

describe("New room presets", () => {
  it("uses a distinct, editable footprint within the builder limits for every room", () => {
    const rooms = Object.values(ROOM_TYPE).map((type) => starterRoom(type).walls)

    expect(new Set(rooms.map(({ width, length }) => width + "x" + length)).size).toBe(rooms.length)
    for (const { width, length, height } of rooms) {
      expect(Math.min(width, length)).toBeGreaterThanOrEqual(BUILDER.wall.min)
      expect(Math.max(width, length)).toBeLessThanOrEqual(BUILDER.wall.max)
      expect(height).toBeGreaterThanOrEqual(BUILDER.ceiling.min)
      expect(height).toBeLessThanOrEqual(BUILDER.ceiling.max)
    }
  })

  it("keeps explicit dimensions when switching rooms and refreshes the others", () => {
    const { walls } = starterRoom(ROOM_TYPE.LivingRoom)
    const laundry = starterRoom(ROOM_TYPE.Laundry, { width: walls.width, height: 3 })

    expect(laundry.walls).toEqual({ width: 4.4, length: 2.2, height: 3 })
    expect(laundry.floor.type).toBe(FLOOR_TYPE.Tiles)
    expect(starterRoom(ROOM_TYPE.Bedroom).floor.type).toBe(FLOOR_TYPE.Carpet)
  })

  it("starts each room type on its own floor", () => {
    const floors = Object.values(ROOM_TYPE).map((type) => `${type} ${starterRoom(type).floor.type} ${starterRoom(type).floor.color}`)

    expect(floors).toEqual([
      "LivingRoom Parquet #6B4A2E", "Bedroom Carpet #8A8580", "Kitchen Tiles #A9A9A9", "Bathroom Tiles #5A5A5A", "DiningRoom Parquet #C9A27E",
      "HomeOffice Parquet #C9A27E", "KidsRoom Carpet #C9A27E", "Hallway Parquet #C9A27E", "Laundry Tiles #C9A27E", "WalkInCloset Parquet #C9A27E",
    ])
  })
})
