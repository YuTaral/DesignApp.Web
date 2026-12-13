import * as THREE from "three"
import { describe, expect, it } from "vitest"

import { ITEM_FORM, ITEM_SHAPE } from "@/lib/constants"
import { dressSurface } from "./decor-3d"
import { surfaceLayout } from "./decor-layout"
import type { PieceItem } from "./piece-kit"
import { pillowShape, throwShape } from "./upholstery"

const table: PieceItem = {
  label: "coffee table", shape: ITEM_SHAPE.Table, form: ITEM_FORM.Standard, width: 110, depth: 60, height: 45,
  color: "#FFFFFF", decorations: ["vase with flowers", "stack of books"],
}

describe("Decorated furniture", () => {
  it("uses only selected props, without duplicating uploaded products or interpreting free text", () => {
    expect(surfaceLayout(table).map((part) => part.kind)).toEqual(["books", "vase"])
    expect(surfaceLayout({ ...table, decorations: [] })).toEqual([])
    expect(surfaceLayout({ ...table, decorations: ["a painting of a vase"] })).toEqual([])
    expect(surfaceLayout({ ...table, productId: "original" })).toEqual([])
  })

  it("batches books and flowers into two coloured meshes that move with the table", () => {
    const parent = new THREE.Group()
    const meshes: THREE.Mesh[] = []

    dressSurface(parent, table)
    parent.rotation.y = Math.PI / 2
    parent.position.set(1, 0, 2)
    parent.updateMatrixWorld()
    parent.traverse((part) => {
      if (part instanceof THREE.Mesh) {
        meshes.push(part)
      }
    })

    expect(meshes).toHaveLength(2)

    for (const mesh of meshes) {
      const bounds = new THREE.Box3().setFromObject(mesh)

      expect(mesh.geometry.hasAttribute("color")).toBe(true)
      expect(bounds.min.y).toBeCloseTo(0.45, 2)
      expect(bounds.min.x).toBeGreaterThan(0.7)
      expect(bounds.max.x).toBeLessThan(1.3)
      expect(bounds.min.z).toBeGreaterThan(1.45)
      expect(bounds.max.z).toBeLessThan(2.55)
    }
  })

  it("keeps the cluster on compact tops and leaves unusably small tops empty", () => {
    const props = surfaceLayout({ ...table, width: 32, depth: 25 })

    expect(props).toHaveLength(2)
    for (const prop of props) {
      expect(Math.abs(prop.x) + 0.15 * prop.scale).toBeLessThan(0.16)
      expect(Math.abs(prop.z) + 0.15 * prop.scale).toBeLessThan(0.125)
    }

    expect(surfaceLayout({ ...table, width: 15 })).toEqual([])
  })

  it("separates the keyboard, display and task lamp and keeps the basin centre clear", () => {
    const desk = surfaceLayout({ ...table, label: "desk", decorations: ["monitor", "keyboard and mouse", "desk lamp"] })
    const basin = surfaceLayout({ ...table, label: "vanity unit", decorations: ["soap pump", "small plant"] })

    expect(desk[0].z).toBeLessThan(desk[1].z)
    expect(desk[2].x).toBeGreaterThan(0.35)
    expect(basin[0].x * basin[1].x).toBeLessThan(0)
  })

  it("keeps a pillow within the requested width and curves the throw down over the front", () => {
    const pillow = pillowShape(0.4, 0.42, 0.19)
    const throwMesh = throwShape(0.42, 0.4, 0.25)

    pillow.computeBoundingBox()
    throwMesh.computeBoundingBox()
    expect(pillow.boundingBox!.max.x).toBeCloseTo(0.2)
    expect(throwMesh.boundingBox!.min.y).toBeLessThan(-0.2)
    expect(throwMesh.boundingBox!.max.z).toBeGreaterThan(0)
    pillow.dispose()
    throwMesh.dispose()
  })
})
