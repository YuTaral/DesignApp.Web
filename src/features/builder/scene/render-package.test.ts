import { afterEach, describe, expect, it, vi } from "vitest"
import { Vector3 } from "three"
import { ITEM_SHAPE } from "@/lib/constants"
import type { Plan } from "../types"
import { drawIds } from "./masks-3d"
import { detailMasks } from "./render-package"

vi.mock("./masks-3d", () => ({ drawIds: vi.fn() }))
vi.mock("./scene-3d", () => ({ buildScene: vi.fn() }))

const plan = { height: 2.7, items: [{ shape: ITEM_SHAPE.Window }, { shape: ITEM_SHAPE.Bed }] } as Plan
const spot = { x: 120, y: 210 }

afterEach(() => vi.unstubAllGlobals())

describe("hosted panorama detail", () => {
  it.each([0, 1, 250, 251, 252])("skips a paid edit for protected ID %i", async (id) => {
    const ids = new Uint8Array(1024 * 1024).fill(id)

    ids[0] = 2
    vi.mocked(drawIds).mockReturnValue([ids, ids])
    vi.stubGlobal("OffscreenCanvas", class {
      getContext() {
        return { createImageData: () => ({ data: new Uint8ClampedArray(ids.length * 4) }) }
      }
    })
    expect(await detailMasks(plan, spot, 90)).toEqual([undefined, undefined])
  })

  it("uses the starting yaw and preserves only furniture IDs in the red channel", async () => {
    const ids = new Uint8Array(1024 * 1024).fill(2)
    const data = new Uint8ClampedArray(ids.length * 4)
    const blob = new Blob()

    ids[0] = 1
    vi.mocked(drawIds).mockReturnValue([ids, ids])
    vi.stubGlobal("OffscreenCanvas", class {
      getContext() {
        return { createImageData: () => ({ data }), putImageData: () => undefined }
      }

      convertToBlob() {
        return Promise.resolve(blob)
      }
    })
    expect(await detailMasks(plan, spot, 90)).toEqual([blob, blob])
    const [view, reverse] = vi.mocked(drawIds).mock.calls.at(-1)![1]
    const direction = view.getWorldDirection(new Vector3())

    expect(direction.x).toBeCloseTo(Math.cos(Math.PI / 15))
    expect(direction.y).toBeCloseTo(-Math.sin(Math.PI / 15))
    expect(direction.z).toBeCloseTo(0)
    const back = reverse.getWorldDirection(new Vector3())

    expect(back.x).toBeCloseTo(-direction.x)
    expect(back.y).toBeCloseTo(direction.y)
    expect(back.z).toBeCloseTo(-direction.z)
    expect([...data.slice(0, 8)]).toEqual([0, 0, 0, 255, 2, 0, 0, 255])
  })
})
