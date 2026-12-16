import * as THREE from "three"
import { OBJECT_STYLE, BACKSPLASH, BUILDER, CASING, CABINET_FRONTS, HANDLE_STYLE, HARDWARE, COVERING_KIND, CURTAIN_LENGTH, CURTAIN_STYLE, ITEM_FORM, ITEM_SHAPE, STYLE_DETAILS, type TilePattern } from "@/lib/constants"
import { type Plan, type PlanItem, type RoomFittings, type WindowCovering, type Worktop } from "../types"
import { cabinetFront, type CabinetModelFittings } from "../models/cabinet-3d"
import { bathroomWallPreset } from "../models/bathroom-models"
import { officeWallPreset } from "../models/office-models"
import { kidsWallPreset } from "../models/kids-models"
import { hallwayWallPreset } from "../models/hallway-models"
import { laundryWallPreset } from "../models/laundry-models"
import { curtainHeading, isCurtains } from "../room/covering"
import { isCabinet } from "../room/fittings"
import { catalogDesign, presetDesign } from "../catalog/catalog-designs"
import { shadePreset } from "../models/living-room-light-models"
import { kitchenHood } from "../models/kitchen-appliance-models"
import { kitchenFittings } from "../models/kitchen-furniture-models"
import { kitchenWallDetail } from "../models/kitchen-wall-models"
import { livingWallPreset, openingPreset } from "../models/living-room-wall-models"
import { bedroomWallPanel } from "../models/bedroom-models"
import { bevelledBox, blockAdder, material } from "../models/blocks-3d"
import { metricUvs, surface } from "./look-3d"
import { wallLength, wallOf, wallPoint } from "../room/room-outline"
import { paintBacksplash, shade } from "./floor-texture"
import { archRadius, casingFor } from "../room/trim"
import { ownSplashColor, splashHeight, SPLASH_TILE_METRES, type Behind } from "../room/worktop"
import { backsplashAspect } from "../room/tile-pattern"
import { tileMaterial, wallTurn } from "./room-shell-3d"

/**
 * The casing around a door, window or archway, in the room's trim color and its width for the room's casing style
 * (narrower next to a corner, so it stays on its wall):
 * down both sides and over the top (round over an arch); an ornate one adds a head cap (a keystone over an arch). A
 * window's also runs under its sill. None for plain reveals.
 * @param plan - The room.
 * @param item - The opening.
 * @param block - Adds a box to the opening's group.
 */
function casing(plan: Plan, item: PlanItem, block: ReturnType<typeof blockAdder>) {
  const width = casingFor(plan, item) / 100
  const depth = BUILDER.scene.trim.casingDepth
  const look = material(plan.finish.trimColor)
  const [w, h, bottom] = [item.width / 100, item.height / 100, item.elevation / 100]
  const arch = archRadius(item) / 100
  const sides = h - arch
  const ornate = plan.finish.details.casing === CASING.Ornate

  if (width <= 0) {
    return
  }

  block(width, sides, depth, -w / 2 - width / 2, bottom + sides / 2, depth / 2, look)
  block(width, sides, depth, w / 2 + width / 2, bottom + sides / 2, depth / 2, look)

  if (arch > 0) {
    const ring = block(1, 1, 1, 0, bottom + sides, depth, look, new THREE.RingGeometry(arch, arch + width, 32, 1, 0, Math.PI))

    ring.scale.set(w / 2 / arch, 1, 1)

    if (ornate) {
      block(0.09, width + 0.04, depth + 0.02, 0, bottom + h + width / 2, (depth + 0.02) / 2, look)
    }
  } else {
    block(w + 2 * width, width, depth, 0, bottom + h + width / 2, depth / 2, look)

    if (ornate) {
      block(w + 2 * width + 0.06, 0.05, depth + 0.03, 0, bottom + h + width + 0.025, (depth + 0.03) / 2, look)
    }
  }

  if (item.shape === ITEM_SHAPE.Window && bottom > 0.05) {
    block(w + width, width * 0.8, depth, 0, bottom - 0.03 - (width * 0.8) / 2, depth / 2, look)
  }
}

/**
 * An outline with a round top (an arch as wide as it is, as tall as its arch), standing on its middle bottom, in metres.
 * @param width - Its width.
 * @param sides - How tall its sides are, under the arch.
 * @param arch - How tall its arch is (0 for square corners).
 */
function archedShape(width: number, sides: number, arch: number) {
  const outline = new THREE.Shape()

  outline.moveTo(-width / 2, 0)
  outline.lineTo(width / 2, 0)
  outline.lineTo(width / 2, sides)

  if (arch > 0) {
    outline.absellipse(0, sides, width / 2, arch, 0, Math.PI, false)
  } else {
    outline.lineTo(-width / 2, sides)
  }

  outline.closePath()

  return outline
}

/**
 * A function that adds a mesh to a group at a point and returns it, for models built of many parts.
 * @param group - The group the meshes go in.
 */
export function placer(group: THREE.Group) {
  return (geometry: THREE.BufferGeometry, look: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, look)

    mesh.position.set(x, y, z)
    group.add(mesh)

    return mesh
  }
}

/**
 * A kitchen unit's worktop, around the unit's middle (z towards its front): a slab on top, standing a little out at the
 * front, and the backsplash on the wall behind it: a low upstand or the worktop's material up to the wall cabinets, or
 * tiles or glass in their own color.
 * @param worktop - The worktop.
 * @param w - The unit's width, in metres.
 * @param d - Its depth.
 * @param h - Its height.
 * @param behind - Whether a wall is behind it (none behind a unit standing out, or the leg of an L), and how high a
 *   window there starts: the backsplash stops below it.
 * @param tiles - How the backsplash's tiles are laid.
 * @param waterfall - Whether the worktop runs down to the floor at both ends (an island's waterfall edge).
 * @param climb - How high the backsplash climbs, in metres, instead of the usual height.
 */
export function worktopModel(worktop: Worktop, w: number, d: number, h: number, behind: Behind, tiles: TilePattern, waterfall = false, climb?: number) {
  const T = BUILDER.scene.worktop
  const group = new THREE.Group()
  // The worktop's own material: a stone's speckle or veins, wood's grain, with their relief (textured by `metricUvs`).
  const top = surface(worktop.color, worktop.material, null)
  const slab = new THREE.Mesh(bevelledBox(w, T.thickness, d + T.overhang), top)
  const own = new THREE.MeshStandardMaterial({
    color: worktop.backsplashColor,
    roughness: worktop.backsplash === BACKSPLASH.Glass ? 0.08 : 0.5,
    metalness: worktop.backsplash === BACKSPLASH.Glass ? 0.2 : 0,
  })
  const height = splashHeight(worktop, h, behind, climb)

  slab.position.set(0, h - T.thickness / 2, T.overhang / 2)
  slab.castShadow = slab.receiveShadow = true
  group.add(slab)

  // A waterfall edge: the same stone down each end to the floor.
  for (const side of waterfall ? [-1, 1] : []) {
    const thickness = Math.min(T.thickness, w * 0.20)
    const end = new THREE.Mesh(bevelledBox(thickness, h - T.thickness, d + T.overhang), top)

    end.position.set(side * (w / 2 - thickness / 2), (h - T.thickness) / 2, T.overhang / 2)
    end.castShadow = true
    group.add(end)
  }

  if (height > 0) {
    // Tiles are painted in the room's pattern at their real size.
    const tiled = worktop.backsplash === BACKSPLASH.Tiles
      ? tileMaterial((context, size, relief) => paintBacksplash(context, worktop.backsplashColor, size, tiles, relief),
        w / SPLASH_TILE_METRES, height / (SPLASH_TILE_METRES * backsplashAspect(tiles)), 4, 0.36, { strength: 0.45 })
      : null
    const splash = new THREE.Mesh(new THREE.BoxGeometry(w, height, 0.012), tiled ?? (ownSplashColor(worktop) ? own : top))

    // The texture repeat already accounts for panel dimensions. Metric UVs would scale it a second time.
    splash.userData.keepUvs = !!tiled
    splash.position.set(0, h + height / 2, -d / 2 + 0.006)
    group.add(splash)
  }

  return group
}

/**
 * A window's curtains or blinds, in the window's own place (x along the wall from its middle, y up from the floor, z out
 * into the room): curtains hang from a rod above it, wider than it, to the sill or the floor, a folded panel at each
 * side (sheers across the glass, seen through); a roller or Roman blind covers the glass's top half; venetian blinds
 * are horizontal slats, tilted open, and vertical blinds slats turned open.
 * @param covering - The covering.
 * @param w - The window's width, in metres.
 * @param h - Its height.
 * @param bottom - Its bottom's height above the floor.
 */
function windowCovering(covering: WindowCovering, w: number, h: number, bottom: number, room: { left: number; right: number }) {
  const C = BUILDER.scene.coverings
  const group = new THREE.Group()
  // The fabric's own look (a linen's weave, velvet's sheen), textured by `metricUvs` below.
  const fabric = surface(covering.color, covering.fabric || C.fabric, null)
  const sheerColor = covering.kind === COVERING_KIND.Sheers ? covering.color : C.sheer
  const sheer = new THREE.MeshStandardMaterial({ color: sheerColor, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: C.sheerOpacity })
  const top = bottom + h
  // A blind sits inside the frame and comes down part of the way.
  const inner = w - 0.04
  const drop = h * C.blindShare
  const put = placer(group)
  // A curtain panel with soft folds across it.
  const panel = (width: number, height: number, heading: ReturnType<typeof curtainHeading>, folds: number) => {
    const geometry = new THREE.PlaneGeometry(width, height, folds * 12, 1)
    const at = geometry.attributes.position

    for (let i = 0; i < at.count; i++) {
      const phase = (at.getX(i) / width + 0.5) * folds * Math.PI * 2
      const wave = heading.style === CURTAIN_STYLE.PinchPleat ? (Math.cos(phase) + Math.cos(phase * 3) * 0.35) / 1.35 : Math.sin(phase)

      at.setZ(i, wave * heading.depth)
    }

    geometry.computeVertexNormals()

    return geometry
  }

  fabric.side = THREE.DoubleSide

  if (isCurtains(covering.kind)) {
    const rod = top + C.rodAbove
    const end = covering.length === CURTAIN_LENGTH.Floor ? 0.02 : Math.max(0.02, bottom - C.belowSill)
    const [left, right] = [-w / 2 - Math.min(C.rodPast, Math.max(0, room.left - C.rodGap)), w / 2 + Math.min(C.rodPast, Math.max(0, room.right - C.rodGap))]
    const [span, middle] = [right - left, (left + right) / 2]
    const side = Math.min(span / 2, Math.max(C.minPanel, w * C.panelShare))
    const heading = curtainHeading(covering.style)
    const metal = material(BUILDER.scene.metal)
    const track = heading.style === CURTAIN_STYLE.Wave
    const fabricPanel = (width: number, x: number, look: THREE.Material, z: number, header: typeof heading, folds = header.folds) => {
      const start = rod - header.gap

      put(panel(width, start - end, header, folds), look, x, (start + end) / 2, z)

      for (let i = 0; i < folds; i++) {
        const at = x - width / 2 + width * (i + 0.5) / folds

        if (header.style === CURTAIN_STYLE.Eyelet) {
          put(new THREE.TorusGeometry(0.018, 0.004, 8, 16), metal, at, rod, z + 0.021)
        } else if (header.style === CURTAIN_STYLE.TabTop) {
          put(new THREE.BoxGeometry(Math.min(0.044, width / folds / 2), header.gap + 0.012, 0.013), look, at, rod - header.gap / 2, z)
        }
      }
    }

    if (track) {
      put(new THREE.BoxGeometry(span, 0.023, 0.045), metal, middle, rod, C.out)
    } else {
      put(new THREE.CylinderGeometry(C.rodRadius, C.rodRadius, span), metal, middle, rod, C.out).rotation.z = Math.PI / 2
    }

    if (covering.kind !== COVERING_KIND.Curtains) {
      const liner = covering.kind === COVERING_KIND.Sheers ? heading : curtainHeading()

      fabricPanel(span, middle, sheer, C.out - 0.03, liner, Math.max(liner.folds, Math.round(span / side * liner.folds)))
    }

    if (covering.kind !== COVERING_KIND.Sheers) {
      fabricPanel(side, left + side / 2, fabric, C.out, heading)
      fabricPanel(side, right - side / 2, fabric, C.out, heading)
    }

    metricUvs(group)

    return group
  }

  switch (covering.kind) {
    case COVERING_KIND.RollerBlind:
      put(new THREE.BoxGeometry(inner, drop, 0.008), fabric, 0, top - drop / 2, C.out * 0.6)
      put(new THREE.CylinderGeometry(0.03, 0.03, inner), fabric, 0, top, C.out * 0.6).rotation.z = Math.PI / 2
      break
    case COVERING_KIND.RomanBlind:
      // Three soft folds stacked at the top, each standing a little further out.
      for (let fold = 0; fold < 3; fold++) {
        put(new THREE.BoxGeometry(inner, drop / 3, 0.02), fabric, 0, top - (drop / 3) * (fold + 0.5), C.out * 0.6 + fold * 0.012)
      }

      break
    case COVERING_KIND.VenetianBlind:
      for (let y = bottom + C.slat / 2; y < top; y += C.slat) {
        put(new THREE.BoxGeometry(inner, 0.004, 0.045), fabric, 0, y, C.out * 0.6).rotation.x = 0.5
      }

      break
    default:
      for (let x = -inner / 2 + C.verticalSlat / 2; x < inner / 2; x += C.verticalSlat) {
        put(new THREE.BoxGeometry(C.verticalSlat * 0.95, h, 0.004), fabric, x, bottom + h / 2, C.out * 0.6).rotation.y = 1.2
      }

      break
  }

  return group
}

/**
 * A window or door in its wall: a framed pane of glass at its height above the floor, or a door leaf with its frame
 * and handle (two leaves for a wide door).
 * @param plan - The room.
 * @param item - The window or door.
 */
export function opening(plan: Plan, item: PlanItem & { wall: number }) {
  const [w, h, bottom] = [item.width / 100, item.height / 100, item.elevation / 100]
  const paint = surface(item.color, item.material, item.sheen)
  const style = item.style && STYLE_DETAILS[item.style]
  const group = new THREE.Group()
  const block = blockAdder(group, paint)
  const frame = Math.min(w / 8, h / 8, 0.06 * (style?.profile ?? 1))
  const at = wallPoint(plan, item.wall, item.x)

  const design = catalogDesign(item.label, item.style)

  casing(plan, item, block)

  if (item.shape === ITEM_SHAPE.Archway) {
    // The dim space beyond, inside a plastered reveal in the archway's color.
    const arch = archRadius(item) / 100
    const sides = h - arch
    const beyond = new THREE.Mesh(new THREE.ShapeGeometry(archedShape(w, sides, arch), 32), material(BUILDER.scene.trim.beyond))
    const reveal = 0.04 * (style?.profile ?? 1)

    beyond.position.set(0, 0, 0.002)
    group.add(beyond)
    block(reveal, sides, 0.01, -w / 2 + reveal / 2, sides / 2, 0.005)
    block(reveal, sides, 0.01, w / 2 - reveal / 2, sides / 2, 0.005)

    if (arch > 0) {
      block(1, 1, 1, 0, sides, 0.006, paint, new THREE.RingGeometry(arch - reveal, arch, 32, 1, 0, Math.PI)).scale.set(w / 2 / arch, 1, 1)
    } else {
      block(w, reveal, 0.01, 0, h - reveal / 2, 0.005)
    }
  } else if (item.shape === ITEM_SHAPE.Window) {
    const pane = new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, emissive: BUILDER.scene.glass, emissiveIntensity: 0.55, roughness: 0.15 })
    // An arched window's round top is a half circle as wide as the window (kept within its height).
    const arch = item.form === ITEM_FORM.Arched ? Math.min(w / 2, h * 0.6) : 0
    const sides = h - arch

    if (arch > 0) {
      const inner = arch - frame / 2
      const outline = new THREE.Shape()

      outline.moveTo(-inner, 0)
      outline.lineTo(inner, 0)
      outline.lineTo(inner, sides - frame / 2)
      outline.absarc(0, sides - frame / 2, inner, 0, Math.PI, false)
      outline.closePath()
      const glass = new THREE.Mesh(new THREE.ShapeGeometry(outline, 32), pane)

      block(1, 1, 1, 0, bottom + sides, frame / 2, paint, new THREE.RingGeometry(arch - frame, arch, 32, 1, 0, Math.PI))
      glass.position.set(0, bottom + frame / 2, 0.004)
      group.add(glass)
    } else {
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - frame, h - frame), pane)

      glass.position.set(0, bottom + h / 2, 0.004)
      group.add(glass)
      block(w, frame, frame, 0, bottom + h - frame / 2, frame / 2)
    }

    block(w, frame, frame, 0, bottom + frame / 2, frame / 2)
    block(frame, sides, frame, -w / 2 + frame / 2, bottom + sides / 2, frame / 2)
    block(frame, sides, frame, w / 2 - frame / 2, bottom + sides / 2, frame / 2)

    if (w > 1.3 && design?.family !== "window") {
      block(frame * 0.8, h, frame, 0, bottom + h / 2, frame / 2)
    }

    if (style && style.profile > 1) {
      block(w - 2 * frame, frame * 0.55, frame, 0, bottom + sides * 0.65, frame / 2)
    }

    if (bottom > 0.05) {
      block(w + 0.08, 0.03, 0.14, 0, bottom - 0.015, 0.07)
    }

    if (item.covering) {
      // The rod reaches past the window only as far as the wall goes on each side.
      const room = { left: item.x / 100 - w / 2, right: wallLength(plan, item.wall) / 100 - item.x / 100 - w / 2 }

      group.add(windowCovering(item.covering, w, h, bottom, room))
    }
  } else {
    const trim = material(shade(item.color, 1.06))
    const metal = new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, roughness: 0.35, metalness: 0.8 })
    const leaves = w > 1.2 ? 2 : 1
    const leaf = (w - 2 * frame) / leaves

    block(frame, h, 0.03, -w / 2 + frame / 2, h / 2, 0.015, trim)
    block(frame, h, 0.03, w / 2 - frame / 2, h / 2, 0.015, trim)
    block(w, frame, 0.03, 0, h - frame / 2, 0.015, trim)

    for (let i = 0; i < leaves; i++) {
      const middle = -w / 2 + frame + leaf * (i + 0.5)
      // The handle sits on the leaf's edge away from its hinge: the middle for a pair of leaves.
      const side = leaves === 2 ? (i === 0 ? 1 : -1) : 1

      if (item.style === OBJECT_STYLE.GlazedDoor) {
        const lower = (h - frame) * 0.49
        const panel = Math.min(leaf * 0.14, 0.10)

        block(leaf - 0.006, lower, 0.04, middle, lower / 2, 0.02)
        block(leaf - 0.006, frame, 0.04, middle, h - frame * 1.5, 0.02)
        for (const jamb of [-1, 1]) {
          block(panel, h - lower - frame, 0.04, middle + jamb * (leaf - panel) / 2, (h - frame + lower) / 2, 0.02)
        }
      } else {
        block(leaf - 0.006, h - frame, 0.04, middle, (h - frame) / 2, 0.02)
      }

      if (style && style.profile > 0.9) {
        for (const fraction of [0.28, 0.72]) {
          block(leaf * 0.72, h * 0.34, 0.012, middle, h * fraction, 0.044, trim)
          block(leaf * 0.65, h * 0.30, 0.012, middle, h * fraction, 0.051)
        }
      }

      if (design?.family !== "door") {
        block(0.12, 0.02, 0.03, middle + side * (leaf / 2 - 0.12), 1.0, 0.06, metal)
      }
    }
  }

  openingPreset(block, item, { w, h, bottom }, paint)
  metricUvs(group)
  group.position.set(at.x / 100, 0, at.y / 100)
  group.rotation.y = wallTurn(wallOf(plan, item.wall))

  return group
}

/**
 * A thing hung on its wall: a picture in its frame (a mirror's glass, a TV's dark screen, or a plain mid-tone face for
 * a painting, which the photo fills with art), or a wall box (a cabinet with a seam per door, a shelf, or a cooker hood with its canopy
 * and a chimney up to the ceiling).
 * @param plan - The room.
 * @param item - The hung object.
 */
export function hung(plan: Plan, item: PlanItem & { wall: number }) {
  const [w, h, d, bottom] = [item.width / 100, item.height / 100, Math.max(item.depth, 1) / 100, item.elevation / 100]
  // Its own material's look (walnut's grain on wall cabinets, a shelf's oak), textured by `metricUvs` below.
  const paint = surface(item.color, item.material, item.sheen)
  const group = new THREE.Group()
  const block = blockAdder(group, paint)
  const name = item.label.toLowerCase()
  const at = wallPoint(plan, item.wall, item.x)

  const design = presetDesign(item.label, item.style)
  const wallSize = { w, d, h, bottom, ceiling: plan.height }

  if (design?.family === "lamp") {
    const locations = name.startsWith("pair of ") ? [-w * 0.30, w * 0.30] : [0]
    const shadeWidth = Math.min(w * 0.82, h * 0.78)
    const metal = material(BUILDER.scene.metal, 0.38)
    const diffuser = material("#FFF1D5")

    for (const x of locations) {
      block(shadeWidth * 0.65, h * 0.46, d * 0.16, x, bottom + h * 0.39, d * 0.08, metal)
      block(shadeWidth * 0.18, h * 0.10, d * 0.61, x, bottom + h * 0.43, d * 0.36, metal)
      shadePreset(block, { width: shadeWidth, height: h * 0.66, depth: d * 0.64, x, y: bottom + h * 0.62, z: d * 0.66 },
        design.index, paint, diffuser)
    }
  } else if (item.shape === ITEM_SHAPE.Niche) {
    if (!livingWallPreset(block, item, wallSize, paint)) {
      niche(item, group, block, paint)
    }
  } else if (item.shape === ITEM_SHAPE.Picture) {
    const frame = Math.min(0.05 * (item.style ? (STYLE_DETAILS[item.style]?.profile ?? 1) : 1), w / 8, h / 8)
    const face = name.includes(BUILDER.mirrorWord)
      ? new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, emissive: BUILDER.scene.glass, emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.6 })
      : name.split(/\W+/).includes(BUILDER.screenWord)
        ? new THREE.MeshStandardMaterial({ color: "#1E1E1E", roughness: 0.25 })
        : material(BUILDER.scene.art)
    face.userData.print = /print|painting|picture|artwork|canvas/i.test(name) && !name.includes(BUILDER.mirrorWord)

    if (!kidsWallPreset(block, item, wallSize, paint) && !officeWallPreset(block, item, wallSize, paint) && !livingWallPreset(block, item, wallSize, paint, face)) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * frame, h - 2 * frame), face)

      // The guide treats the picture surface as content rather than as the frame's paint.
      panel.userData.content = true
      block(w, h, d, 0, bottom + h / 2, d / 2)
      panel.position.set(0, bottom + h / 2, d + 0.002)
      group.add(panel)
    }
  } else if (laundryWallPreset(block, item, wallSize, paint) || hallwayWallPreset(block, item, wallSize, paint) || officeWallPreset(block, item, wallSize, paint) || bathroomWallPreset(block, item, wallSize, paint) || kitchenHood(block, item, wallSize, paint) || kitchenWallDetail(block, item, wallSize, paint)
    || livingWallPreset(block, item, wallSize, paint)) {
    // The selected wall unit has its own construction.
  } else if (name.includes(BUILDER.rangeHoodWords)) {
    // A decorative range hood: a canopy tapering from its full width at the bottom up to the ceiling, with a band along
    // its bottom edge, so it reads as a plaster, wood-clad or metal hood rather than a steel chimney.
    const top = Math.max(bottom + h, plan.height - 0.01)
    const rise = top - bottom
    const { band, narrow } = BUILDER.scene.rangeHood
    const shape = new THREE.BoxGeometry(w, rise, d)
    const corners = shape.attributes.position

    for (let v = 0; v < corners.count; v++) {
      if (corners.getY(v) > 0) {
        corners.setX(v, corners.getX(v) * narrow)
        corners.setZ(v, -d / 2 + (corners.getZ(v) + d / 2) * narrow)
      }
    }

    shape.computeVertexNormals()
    const canopy = new THREE.Mesh(shape, paint)

    canopy.position.set(0, bottom + rise / 2, d / 2)
    group.add(canopy)
    block(w + 0.02, band, d + 0.01, 0, bottom + band / 2, d / 2 + 0.005)
  } else if (name.includes(BUILDER.hoodWord)) {
    const canopy = Math.min(h, 0.25)
    const top = Math.max(bottom + canopy, plan.height - 0.01)

    block(w, canopy, d, 0, bottom + canopy / 2, d / 2)
    block(w * 0.35, top - bottom - canopy, d * 0.5, 0, (top + bottom + canopy) / 2, d * 0.25)
  } else if (bedroomWallPanel(block, item, wallSize, paint)) {
    // The chosen wall-panel construction already fills the opening.
  } else if (isCabinet(item) && h > 0.2) {
    // Fitted cabinets: their doors in the room's fronts, handles near their bottom.
    block(w, h, d, 0, bottom + h / 2, d / 2)
    cabinetFront(block, { width: w, bottom, top: bottom + h, front: d }, item.color, styledFittings(item, plan.finish.fittings), "upper")
  } else {
    // Cabinet doors: a dark seam every 60 cm or so.
    const doors = h > 0.2 ? Math.max(1, Math.round(w / 0.6)) : 1
    const seam = material(shade(item.color, 0.7))

    block(w, h, d, 0, bottom + h / 2, d / 2)

    for (let n = 1; n < doors; n++) {
      block(0.006, h * 0.96, 0.004, -w / 2 + (w * n) / doors, bottom + h / 2, d + 0.002, seam)
    }
  }

  metricUvs(group, isCabinet(item))
  group.position.set(at.x / 100, 0, at.y / 100)
  group.rotation.y = wallTurn(wallOf(plan, item.wall))

  return group
}

/**
 * A niche: a recess in the wall, drawn on it as its darker inside with a deeper shadow under its top and down its left
 * side (the light from above), a thin edge in its color around it, and the front edges of its shelves if it has them.
 * @param item - The niche.
 * @param group - Its group, at the wall.
 * @param block - Adds a box to the group.
 * @param paint - Its color.
 */
function niche(item: PlanItem, group: THREE.Group, block: ReturnType<typeof blockAdder>, paint: THREE.Material) {
  const [w, h, bottom] = [item.width / 100, item.height / 100, item.elevation / 100]
  const arch = archRadius(item) / 100
  const sides = h - arch
  const recess = BUILDER.scene.trim.recessShade
  const inside = new THREE.Mesh(new THREE.ShapeGeometry(archedShape(w, sides, arch), 32), material(shade(item.color, recess)))
  const shadow = material(shade(item.color, recess * 0.8))
  const edge = 0.025 * (item.style ? (STYLE_DETAILS[item.style]?.profile ?? 1) : 1)
  const shelves = /shel/i.test(item.label) ? Math.max(1, Math.floor(h / 0.4)) : 0

  inside.position.set(0, bottom, 0.002)
  group.add(inside)
  block(0.04, sides, 0.002, -w / 2 + 0.02, bottom + sides / 2, 0.004, shadow)

  if (arch === 0) {
    block(w, 0.06, 0.002, 0, bottom + h - 0.03, 0.004, shadow)
    block(w + 2 * edge, edge, 0.01, 0, bottom + h + edge / 2, 0.005)
  } else {
    block(1, 1, 1, 0, bottom + sides, 0.005, paint, new THREE.RingGeometry(arch, arch + edge, 32, 1, 0, Math.PI)).scale.set(w / 2 / arch, 1, 1)
  }

  block(edge, sides, 0.01, -w / 2 - edge / 2, bottom + sides / 2, 0.005)
  block(edge, sides, 0.01, w / 2 + edge / 2, bottom + sides / 2, 0.005)
  block(w + 2 * edge, edge, 0.01, 0, bottom - edge / 2, 0.005)

  for (let n = 1; n <= shelves; n++) {
    block(w, 0.025, 0.02, 0, bottom + (sides * n) / (shelves + 1), 0.01)
  }
}

/** Front profiles and hardware are local to the styled piece; other units keep the room defaults. */
export function styledFittings(item: PlanItem, room: RoomFittings): CabinetModelFittings {
  const kitchen = kitchenFittings(item, room)

  if (kitchen) {
    return kitchen
  }

  if (!item.style) {
    return room
  }

  const profile = STYLE_DETAILS[item.style]
  if (!profile) {
    return room
  }

  const fronts = profile.profile >= 1.25 ? CABINET_FRONTS.Shaker : item.style === OBJECT_STYLE.Glam || item.style === OBJECT_STYLE.MidCentury ? CABINET_FRONTS.Fluted : CABINET_FRONTS.Slab
  const handles = fronts === CABINET_FRONTS.Shaker ? HANDLE_STYLE.CupPull : item.style === OBJECT_STYLE.Modern ? HANDLE_STYLE.EdgePull : HANDLE_STYLE.Bar
  const hardware = item.style === OBJECT_STYLE.Industrial ? HARDWARE.MatteBlack : profile.finish === "brass" || item.style === OBJECT_STYLE.Traditional ? HARDWARE.BrushedBrass : room.hardware

  return { ...room, fronts, handles, hardware }
}
