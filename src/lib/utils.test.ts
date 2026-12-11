import { describe, expect, it } from "vitest"

import { OBJECT_STYLE, OBJECT_STYLES } from "./constants"
import { clamp, isRepeatClick, withArticle } from "./utils"

describe("utils", () => {
  it("puts a or an before a name by its first letter", () => {
    expect(withArticle("accent chair")).toBe("an accent chair")
    expect(withArticle("desk")).toBe("a desk")
  })

  it("keeps a value inside its range", () => {
    expect(clamp(5, 0, 3)).toBe(3)
    expect(clamp(-1, 0, 3)).toBe(0)
    expect(clamp(2, 0, 3)).toBe(2)
  })

  it("counts the second click of a double-click as a repeat", () => {
    expect(isRepeatClick({ detail: 1 })).toBe(false)
    expect(isRepeatClick({ detail: 2 })).toBe(true)
  })
})

describe("OBJECT_STYLE", () => {
  it("names every object style by its own key", () => {
    const keys = Object.keys(OBJECT_STYLES)

    expect(Object.keys(OBJECT_STYLE)).toEqual(keys)
    expect(Object.entries(OBJECT_STYLE).every(([key, value]) => key === value)).toBe(true)
    expect(OBJECT_STYLE.TrackArms).toBe("TrackArms")
  })
})
