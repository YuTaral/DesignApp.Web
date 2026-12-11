import { describe, expect, it } from "vitest"

import {
  contains,
  fitInside,
  fits,
  fromWall,
  isValidOutline,
  moveWall,
  nearestWall,
  normalize,
  pushSection,
  rectangle,
  stretch,
  wallName,
  wallPoint,
  walls,
} from "./room-outline"

const room = { outline: rectangle(4, 5) }
// An L: the bottom-right quarter is cut away, so walls 1 and 3 both face right.
const lShaped = { outline: [{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 300 }, { x: 200, y: 300 }, { x: 200, y: 500 }, { x: 0, y: 500 }] }

describe("walls", () => {
  it("numbers a rectangle's walls back, right, front, left, clockwise from the top-left corner", () => {
    const all = walls(room)

    expect(all.map((wall) => wall.side)).toEqual(["Back", "Right", "Front", "Left"])
    expect(all.map((wall) => wall.length)).toEqual([400, 500, 400, 500])
    expect(all[0]).toMatchObject({ dx: 1, dy: 0, nx: -0, ny: 1 })
  })

  it("names walls on the same side in order", () => {
    expect(wallName(room, 0)).toBe("Back wall")
    expect(wallName(lShaped, 1)).toBe("Right wall 1")
    expect(wallName(lShaped, 3)).toBe("Right wall 2")
  })
})

describe("points and walls", () => {
  it("finds a point along a wall and back", () => {
    const point = wallPoint(room, 1, 100)
    const seen = fromWall(room, 0, 100, 50)

    expect(point).toEqual({ x: 400, y: 100 })
    expect(seen).toEqual({ along: 100, away: 50 })
  })

  it("finds the nearest wall, keeping the point between its ends", () => {
    expect(nearestWall(room, 390, 250)).toEqual({ wall: 1, along: 250 })
    expect(nearestWall(room, -30, -30)).toMatchObject({ along: 0 })
  })

  it("knows what is inside an L-shaped room, walls included", () => {
    expect(contains(lShaped, 100, 400)).toBe(true)
    expect(contains(lShaped, 300, 400)).toBe(false)
    expect(contains(lShaped, 400, 150)).toBe(true)
  })
})

describe("fitting objects", () => {
  it("refuses a footprint that pokes out of the room or into the cut-away corner", () => {
    expect(fits(room, 200, 250, 100, 100)).toBe(true)
    expect(fits(room, 10, 10, 100, 100)).toBe(false)
    expect(fits(lShaped, 250, 350, 100, 100)).toBe(false)
  })

  it("moves a footprint to the nearest place on the grid where it fits", () => {
    expect(fitInside(room, 200, 250, 100, 100)).toEqual({ x: 200, y: 250 })
    expect(fitInside(room, 10, 10, 100, 100)).toEqual({ x: 50, y: 50 })
    expect(fitInside(room, 200, 250, 900, 900)).toEqual({ x: 200, y: 250 })
  })
})

describe("outlines", () => {
  it("tidies an outline: drops corners in the middle of a wall and puts the top-left corner first at 0, 0", () => {
    const tidied = normalize([{ x: 410, y: 10 }, { x: 410, y: 310 }, { x: 10, y: 310 }, { x: 10, y: 10 }, { x: 210, y: 10 }])

    expect(tidied.outline).toEqual([{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 400, y: 300 }, { x: 0, y: 300 }])
    expect(tidied.shift).toEqual({ x: -10, y: -10 })
  })

  it("accepts the outlines the API accepts", () => {
    expect(isValidOutline(room.outline)).toBe(true)
    expect(isValidOutline(lShaped.outline)).toBe(true)
  })

  it("refuses too few corners, too small a room, and corners going anticlockwise", () => {
    expect(isValidOutline(room.outline.slice(0, 3))).toBe(false)
    expect(isValidOutline(rectangle(0.5, 5))).toBe(false)
    expect(isValidOutline([{ x: 0, y: 0 }, { x: 0, y: 500 }, { x: 400, y: 500 }, { x: 400, y: 0 }])).toBe(false)
  })

  it("stretches only the corners on the far sides", () => {
    expect(stretch(room.outline, 6, 5)).toEqual([{ x: 0, y: 0 }, { x: 600, y: 0 }, { x: 600, y: 500 }, { x: 0, y: 500 }])
  })
})

describe("reshaping", () => {
  it("pushes a wall out and moves what hangs on it", () => {
    const moved = moveWall(room.outline, 1, 50)

    expect(moved.outline).toEqual([{ x: 0, y: 0 }, { x: 450, y: 0 }, { x: 450, y: 500 }, { x: 0, y: 500 }])
    expect(moved.move(1, { x: 400, y: 100 })).toEqual({ x: 450, y: 100 })
    expect(moved.move(0, { x: 100, y: 0 })).toEqual({ x: 100, y: 0 })
  })

  it("pushes a section of a wall out into an alcove that is still a valid room", () => {
    const alcove = pushSection(room.outline, 0, 100, 300, 50)
    const tidied = normalize(alcove.outline)

    expect(alcove.outline).toHaveLength(8)
    expect(isValidOutline(tidied.outline)).toBe(true)
    expect(alcove.move(0, { x: 200, y: 0 })).toEqual({ x: 200, y: -50 })
    expect(alcove.move(0, { x: 50, y: 0 })).toEqual({ x: 50, y: 0 })
  })
})
