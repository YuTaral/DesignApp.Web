import { describe, expect, it } from "vitest"

import { ROOM_TYPE } from "@/lib/constants"
import { NO_DESIGN, pickerGroups, searchGroups } from "./picker-rooms"

const plan = (id: string, name: string) => ({ id, name, roomType: ROOM_TYPE.Kitchen, width: 3, length: 4, items: 2, photos: 0, updatedAt: "" })
const design = { id: "d", name: "Summer house", description: "", createdAt: "", updatedAt: "", rooms: [{ roomId: "r1", photoUrl: "/a", planId: "p1" }, { roomId: "r2", photoUrl: "/b" }] }

describe("floor room picker", () => {
  const groups = pickerGroups([design], [plan("p1", "Galley"), plan("p2", "Study")])

  it("groups a design's rooms and leaves the others apart", () => {
    expect(groups.map((g) => [g.id, g.rooms.map((r) => r.planId)])).toEqual([["d", ["p1", null]], [NO_DESIGN, ["p2"]]])
  })

  it("searches designs and rooms by name", () => {
    expect(searchGroups(groups, "summer").designs.map((g) => g.id)).toEqual(["d"])
    expect(searchGroups(groups, "STU").rooms.map((r) => r.name)).toEqual(["Study"])
  })
})
