import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { BUILDER } from "@/lib/constants"

/*
 * The building blocks every 3D model is made of: plain materials and boxes with eased edges, added to a group.
 */

/**
 * A plain material of a color, matte unless a roughness is given (see `sheenRoughness`).
 * @param color - The color, "#RRGGBB" or rgb().
 * @param roughness - How rough (unshiny) it is.
 */
export function material(color: string, roughness: number = BUILDER.scene.sheen.plain) {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness, metalness: 0 })
}

/**
 * A box with its edges eased by a few millimetres (a share of its thinnest side), so they catch a highlight; a part
 * thinner than `BUILDER.scene.bevel.thinnest` (a seam, a pane, a rail) stays a plain box.
 * @param bw - Its width, in metres.
 * @param bh - Its height.
 * @param bd - Its depth.
 */
export function bevelledBox(bw: number, bh: number, bd: number) {
  const { share, least, most, thinnest, segments } = BUILDER.scene.bevel
  const thinnestSide = Math.min(bw, bh, bd)

  if (thinnestSide < thinnest) {
    return new THREE.BoxGeometry(bw, bh, bd)
  }

  return new RoundedBoxGeometry(bw, bh, bd, segments, Math.min(most, Math.max(least, thinnestSide * share)))
}

/**
 * A function that adds a box to a group, casting and receiving shadows: its width, height and depth, where its middle
 * is, its look (the group's paint when missing) and, in place of the box, another shape scaled afterwards. A box's
 * edges are eased (see `bevelledBox`), so they catch the light as a real board's do.
 * @param group - The group the boxes go in.
 * @param paint - Their usual look.
 * @returns The function, which returns the mesh it added.
 */
export function blockAdder(group: THREE.Group, paint: THREE.Material) {
  return (bw: number, bh: number, bd: number, x: number, y: number, z: number, look: THREE.Material = paint, geometry?: THREE.BufferGeometry) => {
    const mesh = new THREE.Mesh(geometry ?? bevelledBox(bw, bh, bd), look)

    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)

    return mesh
  }
}
