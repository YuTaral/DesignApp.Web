import * as THREE from "three"
import { BUILDER, CEILING_STYLE, MOULDING, WAINSCOT, WALL_FINISH, ZONE, type FloorType, type TilePattern, type WallFinish } from "@/lib/constants"
import { type OutlinePoint, type Plan, type PlanItem } from "../types"
import { blockAdder, material } from "../models/blocks-3d"
import { cornerShading, isShared, toRelief } from "./look-3d"
import { wallOf, wallPoint, walls, type OutlineWall } from "../room/room-outline"
import { FLOOR_TILE_METRES, paintFloor, shade } from "./floor-texture"
import { trimBands, trimRuns } from "../room/trim"
import { paintWall, WALL_TILE_METRES, wallSurface } from "./wall-texture"
import { floorTilePattern, wallTilePattern } from "../room/tile-pattern"

/**
 * What a pixel of an object mask render holds: 1 + the object's position in `plan.items`, or one of these for the
 * room's surfaces (0 is nothing).
 */
export const MASK_ID = { floor: 250, wall: 251, ceiling: 252 } as const

/**
 * The soft shading along a wall's foot and along its top where it meets the ceiling, just in front of it.
 * @param plan - The room.
 * @param wall - The wall.
 */
export function wallShading(plan: Plan, wall: OutlineWall) {
  const turn = wallTurn(wall)
  const inward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Object3D().up, turn).multiplyScalar(0.003)
  const { band } = BUILDER.scene.contact

  return [true, false].map((foot) => {
    const strip = cornerShading(wall.length / 100, foot)

    strip.position.set((wall.start.x + wall.end.x) / 200, foot ? band / 2 : plan.height - band / 2, (wall.start.y + wall.end.y) / 200).add(inward)
    strip.rotation.y = turn

    return strip
  })
}

/**
 * A wall as a plane facing into the room, marked with which wall it is.
 * @param plan - The room.
 * @param wall - The wall.
 * @param paint - Its material.
 */
export function wallMesh(plan: Plan, wall: OutlineWall, paint: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wall.length / 100, plan.height), paint)

  mesh.position.set((wall.start.x + wall.end.x) / 200, plan.height / 2, (wall.start.y + wall.end.y) / 200)
  mesh.rotation.y = wallTurn(wall)
  mesh.userData.wall = wall.index

  return mesh
}

/**
 * An area of the floor in its own material and color: the material's texture at its real size, lying just above the
 * floor (under rugs) and turned as on the plan. It counts as the floor in the masks.
 * @param item - The area.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 * @param tiles - How the room's tiles are laid (for a tiled area).
 */
export function floorZone(item: PlanItem, anisotropy: number, tiles: TilePattern) {
  const [w, d] = [item.width / 100, item.depth / 100]
  const paint = tileMaterial((context, size) => paintFloor(context, item.material as FloorType, item.color, size, tiles), w / FLOOR_TILE_METRES, d / FLOOR_TILE_METRES, anisotropy, 0.7)
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), paint)

  mesh.rotation.set(-Math.PI / 2, 0, -THREE.MathUtils.degToRad(item.rotation))
  mesh.position.set(item.x / 100, ZONE.lift, item.y / 100)
  mesh.receiveShadow = true
  mesh.userData.surface = MASK_ID.floor

  return mesh
}

/**
 * An area of a wall in its own finish and color: the finish's texture at its real size (plain paint is its color),
 * just in front of the wall, under its windows, doors, skirting and what hangs on it. It counts as the wall in the masks.
 * @param plan - The room.
 * @param item - The area.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 */
export function wallZone(plan: Plan, item: PlanItem & { wall: number }, anisotropy: number) {
  const [w, h] = [item.width / 100, item.height / 100]
  const finish = item.material as WallFinish
  const paint =
    finish === WALL_FINISH.Paint
      ? material(item.color)
      : tileMaterial((context, size) => paintWall(context, finish, item.color, size, wallTilePattern(plan.finish.fittings)), w / WALL_TILE_METRES, h / WALL_TILE_METRES, anisotropy)
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paint)
  const group = new THREE.Group()
  const at = wallPoint(plan, item.wall, item.x)

  mesh.position.set(0, item.elevation / 100 + h / 2, ZONE.lift)
  mesh.receiveShadow = true
  group.add(mesh)
  group.position.set(at.x / 100, 0, at.y / 100)
  group.rotation.y = wallTurn(wallOf(plan, item.wall))
  group.userData.surface = MASK_ID.wall

  return group
}

/**
 * A wall's surface: the room's wall finish and color, or the accent wall's own; plain paint is a matte color, any other
 * finish a texture of it (bricks, panels, tiles...) at its real size along the wall.
 * @param plan - The room.
 * @param wall - The wall.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 */
export function wallPaint(plan: Plan, wall: OutlineWall, anisotropy: number) {
  const [kind, color] = wallSurface(plan, wall.index)

  if (kind === WALL_FINISH.Paint) {
    return material(color, BUILDER.scene.paintSheen[plan.finish.wallSheen])
  }

  return tileMaterial((context, size) => paintWall(context, kind, color, size, wallTilePattern(plan.finish.fittings)), wall.length / 100 / WALL_TILE_METRES, plan.height / WALL_TILE_METRES, anisotropy, undefined, BUILDER.scene.finish.wallRelief)
}

/**
 * The trim along a wall, in the room's trim color, stopping at its doors, archways and windows (and their casings): the
 * skirting at its foot, the wainscoting with its cap, the dado and picture rails, and the crown (with a step under it,
 * so it reads as a profile). It counts as the wall in the masks.
 * @param plan - The room.
 * @param wall - The wall.
 */
export function trim(plan: Plan, wall: OutlineWall) {
  const base = BUILDER.scene.skirting
  const group = new THREE.Group()
  const paint = material(plan.finish.trimColor)
  const block = blockAdder(group, paint)
  // Trim between two heights (in cm), along the wall's stretches clear of openings.
  const run = (bottom: number, height: number, depth: number) => {
    for (const [from, to] of trimRuns(plan, wall.index, bottom, bottom + height)) {
      block((to - from) / 100, height / 100, depth / 100, ((from + to) / 2 - wall.length / 2) / 100, (bottom + height / 2) / 100, depth / 200)
    }
  }

  run(0, base.height * 100, base.depth * 100)

  for (const band of trimBands(plan)) {
    run(band.bottom, band.height, band.depth)

    if (band.kind === MOULDING.Crown) {
      run(band.bottom - band.height * 0.35, band.height * 0.35, band.depth * 0.5)
    }
  }

  if (plan.finish.details.wainscot !== WAINSCOT.None) {
    wainscot(plan, wall, block, paint)
  }

  group.position.set((wall.start.x + wall.end.x) / 200, 0, (wall.start.y + wall.end.y) / 200)
  group.rotation.y = wallTurn(wall)
  group.userData.surface = MASK_ID.wall

  return group
}

/**
 * A wall's wainscoting, from the skirting up to the dado height, along its stretches clear of openings: a board in the
 * trim color, and on it beadboard's grooves, or shaker panels' frames (raised panels add a raised middle to each).
 * @param plan - The room.
 * @param wall - The wall.
 * @param block - Adds a box to the wall's trim.
 * @param paint - The trim's look.
 */
function wainscot(plan: Plan, wall: OutlineWall, block: ReturnType<typeof blockAdder>, paint: THREE.Material) {
  const { panel, rail } = BUILDER.scene.trim
  const bottom = BUILDER.scene.skirting.height
  const top = BUILDER.wainscotHeight / 100 - rail.height / 2
  const tall = top - bottom
  const middle = bottom + tall / 2
  const seam = material(shade(plan.finish.trimColor, 0.8))

  for (const [from, to] of trimRuns(plan, wall.index, 0, BUILDER.wainscotHeight)) {
    const [left, width] = [(from - wall.length / 2) / 100, (to - from) / 100]

    block(width, tall, 0.006, left + width / 2, middle, 0.003, paint)

    if (plan.finish.details.wainscot === WAINSCOT.Beadboard) {
      for (let x = left + panel.board; x < left + width - 0.01; x += panel.board) {
        block(0.004, tall, 0.002, x, middle, 0.007, seam)
      }

      continue
    }

    // Frames: a rail along the top and bottom, and a stile between panels about 60 cm wide.
    const panels = Math.max(1, Math.round(width / 0.6))
    const each = (width - (panels + 1) * panel.frame) / panels

    block(width, panel.frame, panel.depth, left + width / 2, top - panel.frame / 2, panel.depth / 2)
    block(width, panel.frame, panel.depth, left + width / 2, bottom + panel.frame / 2, panel.depth / 2)

    for (let n = 0; n <= panels; n++) {
      block(panel.frame, tall, panel.depth, left + panel.frame / 2 + n * (each + panel.frame), middle, panel.depth / 2)
    }

    if (plan.finish.details.wainscot === WAINSCOT.RaisedPanels && each > 0.1) {
      for (let n = 0; n < panels; n++) {
        const x = left + panel.frame + each / 2 + n * (each + panel.frame)

        block(each - 2 * panel.inset - 0.04, tall - 2 * panel.frame - 0.06, panel.depth * 0.8, x, middle, panel.depth * 0.4)
      }
    }
  }
}

/**
 * The ceiling's shape under its paint: exposed beams across the room's shorter span (in the beams' color), a grid of
 * coffer ribs, or a tray's lower border along every wall (both in the ceiling's color); nothing for a flat ceiling.
 * Beams and ribs stop where the room's outline does. They count as the ceiling in the masks.
 * @param plan - The room.
 */
export function ceilingDetails(plan: Plan) {
  const details = plan.finish.details
  const { beam, coffer, tray } = BUILDER.scene.trim
  const group = new THREE.Group()
  const ceilingLook = new THREE.MeshStandardMaterial({ color: plan.finish.ceilingColor, emissive: plan.finish.ceilingColor, emissiveIntensity: 0.4, roughness: 0.9 })
  const block = blockAdder(group, ceilingLook)
  const xs = plan.outline.map((p) => p.x)
  const ys = plan.outline.map((p) => p.y)
  const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  // Lines across the room every so often (in cm), along x (at a y) or along z (at an x), cut to the room's outline.
  const lines = (alongX: boolean, every: number, width: number, height: number, look: THREE.Material) => {
    const [from, to] = alongX ? [back, front] : [left, right]
    const count = Math.max(1, Math.round((to - from) / every))
    const step = (to - from) / count

    for (let n = 0; n < count; n++) {
      const at = from + step * (n + 0.5)

      for (const [a, b] of crossing(plan.outline, alongX, at)) {
        const [length, middle] = [(b - a) / 100, (a + b) / 200]

        if (alongX) {
          block(length, height, width, middle, plan.height - height / 2, at / 100, look)
        } else {
          block(width, height, length, at / 100, plan.height - height / 2, middle, look)
        }
      }
    }
  }

  group.userData.surface = MASK_ID.ceiling

  if (details.ceiling === CEILING_STYLE.Beams) {
    // The beams span the room's shorter side, so they run along it.
    lines(right - left <= front - back, beam.every * 100, beam.width, beam.height, material(details.beamColor))
  } else if (details.ceiling === CEILING_STYLE.Coffered) {
    lines(true, coffer.size * 100, coffer.rib, coffer.depth, ceilingLook)
    lines(false, coffer.size * 100, coffer.rib, coffer.depth, ceilingLook)
  } else if (details.ceiling === CEILING_STYLE.Tray) {
    for (const wall of walls(plan)) {
      const border = new THREE.Group()

      blockAdder(border, ceilingLook)(wall.length / 100, tray.drop, tray.border, 0, plan.height - tray.drop / 2, tray.border / 2)
      border.position.set((wall.start.x + wall.end.x) / 200, 0, (wall.start.y + wall.end.y) / 200)
      border.rotation.y = wallTurn(wall)
      group.add(border)
    }
  }

  return group
}

/**
 * Where a straight line across the room is inside its outline, in cm along the line: pairs of where it goes in and
 * comes out, as the outline's edges cross it.
 * @param outline - The room's outline.
 * @param alongX - Whether the line runs along x (at a y), else along y (at an x).
 * @param at - The line's y (or x).
 */
function crossing(outline: OutlinePoint[], alongX: boolean, at: number): [number, number][] {
  const hits: number[] = []

  for (const [n, p] of outline.entries()) {
    const q = outline[(n + 1) % outline.length]
    const [pa, qa, pb, qb] = alongX ? [p.y, q.y, p.x, q.x] : [p.x, q.x, p.y, q.y]

    if ((pa <= at && at < qa) || (qa <= at && at < pa)) {
      hits.push(pb + ((at - pa) * (qb - pb)) / (qa - pa))
    }
  }

  hits.sort((a, b) => a - b)

  return hits.flatMap((hit, n) => (n % 2 === 0 && n + 1 < hits.length ? [[hit, hits[n + 1]] as [number, number]] : []))
}

/**
 * How a wall is turned: the same turn as its plane, so a model's x runs along the wall from its left end (facing it)
 * and its z points into the room.
 * @param wall - The wall.
 */
export function wallTurn(wall: OutlineWall) {
  return -Math.atan2(wall.dy, wall.dx)
}

/**
 * The floor's material: its pattern painted in its color, repeated every `FLOOR_TILE_METRES` (the floor's texture
 * coordinates are in metres).
 * @param plan - The room.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 */
export function floorMaterial(plan: Plan, anisotropy: number) {
  return tileMaterial((context, size) => paintFloor(context, plan.floorType, plan.floorColor, size, floorTilePattern(plan.finish.fittings)), 1 / FLOOR_TILE_METRES, 1 / FLOOR_TILE_METRES, anisotropy, 0.7, BUILDER.scene.finish.floorRelief)
}

/**
 * A matte material of a painted tile repeated across a surface (a floor's or a wall's pattern).
 * @param paint - Paints the tile on a square canvas of a size.
 * @param repeatX - How many times the tile repeats across the surface's texture coordinates.
 * @param repeatY - How many times it repeats up them.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 * @param roughness - How rough it looks.
 * @param relief - Strength from color, or a separate painted height map for recessed grout.
 */
export function tileMaterial(paint: (context: CanvasRenderingContext2D, size: number, relief?: boolean) => void,
  repeatX: number, repeatY: number, anisotropy: number, roughness = 0.85, relief: number | { strength: number } = 0) {
  const strength = typeof relief === "number" ? relief : relief.strength
  const side = BUILDER.scene.finish.tileCanvas
  const canvas = document.createElement("canvas")
  const tiled = (source: HTMLCanvasElement, colorSpace: THREE.ColorSpace) => {
    const made = new THREE.CanvasTexture(source)

    made.colorSpace = colorSpace
    made.wrapS = made.wrapT = THREE.RepeatWrapping
    made.repeat.set(repeatX, repeatY)
    made.anisotropy = anisotropy

    return made
  }

  canvas.width = canvas.height = side
  paint(canvas.getContext("2d")!, side)
  const texture = tiled(canvas, THREE.SRGBColorSpace)

  if (strength <= 0) {
    return new THREE.MeshStandardMaterial({ map: texture, roughness, metalness: 0 })
  }

  // The same pattern as relief: its darker lines (board edges, grout, mortar) lie lower and catch the light.
  const bumps = document.createElement("canvas")

  bumps.width = bumps.height = side
  const context = bumps.getContext("2d", { willReadFrequently: true })!

  if (typeof relief === "number") {
    context.drawImage(canvas, 0, 0)
  } else {
    paint(context, side, true)
  }

  toRelief(context, side)

  return new THREE.MeshStandardMaterial({ map: texture, roughness, metalness: 0, normalMap: tiled(bumps, THREE.NoColorSpace), normalScale: new THREE.Vector2(strength, strength) })
}

/**
 * Frees a material and its own textures (its color, relief, roughness and fade); shared ones stay (see `isShared`).
 * @param m - The material.
 */
export function release(m: THREE.MeshStandardMaterial) {
  for (const map of [m.map, m.normalMap, m.roughnessMap, m.alphaMap]) {
    if (!isShared(map)) {
      map?.dispose()
    }
  }

  m.dispose()
}

/**
 * Frees a scene's (or one model's) GPU memory: its meshes' geometry, materials and their own textures (shared ones
 * stay, see `isShared`).
 * @param scene - The scene or model.
 */
export function dispose(scene: THREE.Object3D) {
  scene.traverse((object) => {
    if (object instanceof THREE.DirectionalLight && object.castShadow) {
      object.shadow.dispose()
    }

    if (!(object instanceof THREE.Mesh)) {
      return
    }

    object.geometry.dispose()

    for (const m of [object.material].flat() as THREE.MeshStandardMaterial[]) {
      release(m)
    }
  })
}
