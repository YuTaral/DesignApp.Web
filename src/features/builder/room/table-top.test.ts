import { describe, expect, it } from "vitest"

import { ITEM_FORM, ITEM_SHAPE } from "@/lib/constants"
import { hasTableTop, tableDisplayLabel, tableTopForm, tableTopName, tabletopCorners } from "./table-top"

describe("tabletops", () => {
  it("reads older catalog shapes as the outline they look like", () => {
    const dining = { label: "dining table", shape: ITEM_SHAPE.Table, form: ITEM_FORM.Standard, width: 160, depth: 90 }
    const round = { label: "side table", shape: ITEM_SHAPE.Cylinder, form: ITEM_FORM.Standard, width: 50, depth: 50 }
    const oval = { ...round, depth: 40 }

    expect(tableTopForm(dining)).toBe(ITEM_FORM.Rectangular)
    expect(tableTopForm(round)).toBe(ITEM_FORM.Circular)
    expect(tableTopForm(oval)).toBe(ITEM_FORM.Oval)
    expect(tableTopName({ ...dining, form: ITEM_FORM.LShaped })).toBe("L-shaped")
  })

  it("has no tabletop on things that are only called tables", () => {
    expect(hasTableTop({ label: "coffee table", shape: ITEM_SHAPE.Table })).toBe(true)
    expect(hasTableTop({ label: "bar cart", shape: ITEM_SHAPE.Table })).toBe(false)
  })

  it("drops a shape word from the name once the user picks the tabletop", () => {
    expect(tableDisplayLabel({ label: "Round dining table", form: ITEM_FORM.Oval })).toBe("dining table")
    expect(tableDisplayLabel({ label: "Round dining table", form: ITEM_FORM.Standard })).toBe("Round dining table")
  })

  it("draws polygon tops to the table's size, and leaves the others to their own geometry", () => {
    const hexagon = tabletopCorners(ITEM_FORM.Hexagonal, 200, 100)

    expect(hexagon).toHaveLength(6)
    expect(hexagon?.[0]).toEqual([-100, 0])
    expect(tabletopCorners(ITEM_FORM.Octagonal, 100, 100)).toHaveLength(8)
    expect(tabletopCorners(ITEM_FORM.Rectangular, 100, 100)).toBeNull()
  })
})
