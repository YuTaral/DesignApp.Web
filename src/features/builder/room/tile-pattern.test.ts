import { describe, expect, it } from "vitest"

import { TILE_PATTERN } from "@/lib/constants"
import { paintBacksplash } from "../scene/floor-texture"
import { backsplashAspect } from "./tile-pattern"

describe("backsplash tile proportions", () => {
  it("draws six equal edges at the physical repeat size, including wrapped tiles", () => {
    const aspect = backsplashAspect(TILE_PATTERN.Hexagon)
    const paths: [number, number][][] = []
    const point = (x: number, y: number) => paths.at(-1)!.push([x, y * aspect])
    const context = {
      beginPath: () => paths.push([]),
      moveTo: point,
      lineTo: point,
      closePath() {},
      fillRect() {},
      fill() {},
      stroke() {},
    } as unknown as CanvasRenderingContext2D

    paintBacksplash(context, "#F2F0EB", 512, TILE_PATTERN.Hexagon)
    expect(paths.length).toBeGreaterThan(56)

    for (const path of paths) {
      expect(path).toHaveLength(6)

      for (const [index, [x, y]] of path.entries()) {
        const [nextX, nextY] = path[(index + 1) % path.length]

        expect(Math.hypot(nextX - x, nextY - y)).toBeCloseTo(512 / 12)
      }
    }
  })

  it("keeps square repeats for the other patterns", () => {
    for (const pattern of Object.values(TILE_PATTERN)) {
      if (pattern !== TILE_PATTERN.Hexagon) {
        expect(backsplashAspect(pattern)).toBe(1)
      }
    }
  })
})
