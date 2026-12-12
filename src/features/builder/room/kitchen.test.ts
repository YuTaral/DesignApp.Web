import { describe, expect, it } from "vitest"

import { HANDLE_STYLE, KITCHEN, KITCHEN_LOWER, KITCHEN_MIDDLE, KITCHEN_UPPER } from "@/lib/constants"
import type { KitchenColumn, KitchenLayout } from "../types"
import { withKitchenColumns, withRowStyle } from "./kitchen"

const cabinet: KitchenColumn = { width: 60, lower: KITCHEN_LOWER.Cabinet, middle: KITCHEN_MIDDLE.Microwave, upper: KITCHEN_UPPER.Cabinet }
const layout: KitchenLayout = { columns: [{ ...cabinet, upperStyle: { height: 45 } }, cabinet, { ...cabinet, upperStyle: { height: 65 } }] }

describe("editing selected kitchen modules", () => {
  it("changes one row property without copying other properties between modules", () => {
    const updated = withKitchenColumns(layout, [0, 2], (column) => ({
      upperStyle: withRowStyle(column.upperStyle, { handles: HANDLE_STYLE.Knob }),
    }))

    expect(updated.columns[0].upperStyle).toEqual({ height: 45, handles: HANDLE_STYLE.Knob })
    expect(updated.columns[2].upperStyle).toEqual({ height: 65, handles: HANDLE_STYLE.Knob })
    expect(updated.columns[1]).toBe(cabinet)
  })

  it("validates each selected module when the batch changes width and type", () => {
    const updated = withKitchenColumns(layout, [0, 2], () => ({ lower: KITCHEN_LOWER.TallFridge, width: KITCHEN.maxModule + 1 }))

    for (const index of [0, 2]) {
      expect(updated.columns[index]).toMatchObject({ width: KITCHEN.maxModule, middle: KITCHEN_MIDDLE.None, upper: KITCHEN_UPPER.None })
      expect(updated.columns[index].upperStyle).toBeUndefined()
    }
    expect(updated.columns[1]).toBe(cabinet)
  })
})
