import * as THREE from "three"

import type { PlanItem } from "../types"
import { isEllipticalTop, tabletopCorners } from "../room/table-top"

/** Builds a tabletop centered on its thickness, or lets rectangle callers keep their original edge treatment. */
export function tabletopGeometry(form: PlanItem["form"], width: number, depth: number, thickness: number, taper = 1) {
  if (isEllipticalTop(form)) {
    const disc = new THREE.CylinderGeometry(0.5, taper / 2, thickness, 48)

    return disc.scale(width, 1, depth)
  }

  const corners = tabletopCorners(form, width, depth)

  if (!corners) {
    return null
  }

  const top = new THREE.Shape(corners.map(([x, z]) => new THREE.Vector2(x, -z)))
  const slab = new THREE.ExtrudeGeometry(top, { depth: thickness, bevelEnabled: false })

  return slab.rotateX(-Math.PI / 2).translate(0, -thickness / 2, 0)
}
