import { describe, expect, it } from "vitest"
import { wrapYaw } from "./panorama-limits"

describe("the panorama heading", () => {
  it.each([[-180, -180], [180, 180], [181, -179], [-181, 179], [1081, 1]])("wraps %s to %s", (yaw, expected) => {
    expect(wrapYaw(yaw)).toBe(expected)
  })
})
