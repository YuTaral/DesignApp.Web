import { describe, expect, it } from "vitest"

import { designRooms } from "@/features/designs/rooms"
import { ROOM_TYPE } from "@/lib/constants"
import { pickerRooms } from "./picker-rooms"

const plan = (id: string, name: string, designId: string | null = null, photos = 1) => ({
  id, name, designId, roomType: ROOM_TYPE.Kitchen, width: 3, length: 4, items: 2, photos, updatedAt: "",
})
const design = (id: string, rooms: { roomId: string; photoUrl: string; planId?: string }[]) => ({
  id, name: id, description: "", createdAt: "", updatedAt: "", isPublic: false, rooms,
})
const house = design("house", [{ roomId: "r1", photoUrl: "/a", planId: "p1" }, { roomId: "r2", photoUrl: "/b" }, { roomId: "r3", photoUrl: "/c", planId: "p1" }])
const flat = design("flat", [{ roomId: "r4", photoUrl: "/d", planId: "p3" }])
const plans = [plan("p1", "Galley", "house"), plan("p2", "Study"), plan("p3", "Loft", "flat"), plan("p4", "Attic", "house", 0), plan("p5", "Cellar", null, 0)]

describe("a design's rooms", () => {
  it("keeps a room's latest photo set and leaves out rooms without photos", () => {
    expect(designRooms(house, plans).map((room) => [room.key, room.photo.roomId])).toEqual([["p1", "r3"], ["r2", "r2"]])
  })
})

describe("floor room picker", () => {
  it("offers the design's rooms and those in no design, never another design's", () => {
    const { own, loose } = pickerRooms(house, [house, flat], plans, "")

    expect(own.map((room) => room.planId)).toEqual(["p1", null])
    expect(loose.map((room) => room.planId)).toEqual(["p2"])
  })

  it("searches rooms by name", () => {
    expect(pickerRooms(house, [house, flat], plans, "STU").loose.map((room) => room.name)).toEqual(["Study"])
    expect(pickerRooms(house, [house, flat], plans, "STU").own).toEqual([])
  })
})
