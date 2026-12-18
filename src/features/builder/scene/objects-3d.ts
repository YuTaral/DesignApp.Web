import * as THREE from "three"
import { dressSurface } from "../models/decor-3d"
import { BUILDER, PRODUCTS, ITEM_FORM, ITEM_SHAPE, type ItemShape } from "@/lib/constants"
import { type Plan, type PlanItem, type RoomFittings } from "../types"
import { bathroomFloorPreset } from "../models/bathroom-models"
import { diningFloorPreset } from "../models/dining-models"
import { officeFloorPreset } from "../models/office-models"
import { kidsFloorPreset } from "../models/kids-models"
import { hallwayFloorPreset } from "../models/hallway-models"
import { laundryFloorPreset } from "../models/laundry-models"
import { closetFloorPreset } from "../models/closet-models"
import { isCabinet } from "../room/fittings"
import { catalogDesign } from "../catalog/catalog-designs"
import { livingFloorPreset } from "../models/living-room-models"
import { kitchenAppliance } from "../models/kitchen-appliance-models"
import { kitchenRun } from "../models/kitchen-3d"
import { kitchenFurniture, kitchenIsland } from "../models/kitchen-furniture-models"
import { coffeeTablePreset, mediaStandPreset } from "../models/product-models"
import { extraModel } from "../models/bedroom-extra-models"
import { bedroomFloorPreset } from "../models/bedroom-models"
import { isCeilingLight, isLightOn } from "../room/lights"
import { productTexture } from "./product-texture"
import { blockAdder } from "../models/blocks-3d"
import { pieceKit, type PieceBuilder, type PieceItem, type PieceOptions } from "../models/piece-kit"
import { bedPiece, chairPiece, sofaPiece } from "../models/piece-seats"
import { boxPiece, cylinderPiece, lampPiece, plantPiece, roundedPiece, rugPiece, tablePiece } from "../models/piece-forms"
import { stairsPiece } from "../models/stairs-3d"
import { contactShadow, metricUvs } from "./look-3d"
import { hasParts, isMountedShape, isWallItem, legSide, partsOf } from "../room/builder-store"
import { fromWall, seenFrom, wallLength, wallOf, wallPoint } from "../room/room-outline"
import { behindUnit, OPEN_BEHIND, type Behind } from "../room/worktop"
import { isEllipticalTop } from "../room/table-top"
import { backsplashTilePattern } from "../room/tile-pattern"
import { ceilingFixture, showPrints, switchOn } from "./lighting-3d"
import { hung, opening, styledFittings, worktopModel } from "./openings-3d"
import { trim, wallMesh, wallPaint, wallTurn, wallZone } from "./room-shell-3d"

/**
 * What is behind an object shown on its own: its real surroundings, except that a fitted kitchen (which always stands against
 * a wall) is shown with one, so its backsplash and the height it climbs can be seen while it is edited.
 * @param plan - The room.
 * @param item - The object.
 */
function previewBehind(plan: Plan, item: PlanItem): Behind {
  const real = item.worktop ? behindUnit(plan, item) : OPEN_BEHIND

  return item.kitchen && real.wall === null ? { wall: 0, sill: real.sill } : real
}

/**
 * One object's model on its own, as the room draws it (its shape, fronts, legs, shade, material and color), its middle
 * at the origin and facing the front (+z): the add dialog's preview. A thing on a wall is drawn on the room's own wall,
 * then taken off it.
 * @param plan - The room, for its ceiling, light and fittings (a cabinet's fronts and handles).
 * @param item - The object.
 * @returns Its model; free it with `dispose` when done.
 */
export function objectModel(plan: Plan, item: PlanItem) {
  const onWall = isWallItem(item) ? { ...item, wall: item.wall, x: wallLength(plan, item.wall) / 2 } : null
  const group = isCeilingLight(item.shape)
    ? ceilingFixture(plan, item, true)
    : onWall
      ? isMountedShape(item.shape) ? hung(plan, onWall) : opening(plan, onWall)
      : model(item, previewBehind(plan, item), plan.finish.fittings)
  const holder = new THREE.Group()

  group.position.set(0, 0, 0)
  group.rotation.set(0, 0, 0)
  // The preview has its own ground shadows. Reusing the room's planar shadow cards can look like duplicate hardware.
  group.traverse((part) => {
    if (part.userData.shading) {
      part.visible = false
    }
  })
  showPrints(group)
  holder.add(group)

  const middle = new THREE.Box3().setFromObject(holder).getCenter(new THREE.Vector3())

  group.position.sub(middle)

  return holder
}

/** Draws an opening and the actual wall around it, facing the preview camera along its local Z axis. */
export function openingWallModel(plan: Plan, item: PlanItem & { wall: number }, anisotropy: number, replaced?: PlanItem) {
  const wall = wallOf(plan, item.wall)
  const items = replaced && plan.items.includes(replaced)
    ? plan.items.map((neighbor) => neighbor === replaced ? item : neighbor)
    : [...plan.items, item]
  const previewPlan = { ...plan, items }
  const wallScene = new THREE.Group()
  const origin = wallPoint(plan, wall.index, wall.length / 2)
  const axis = new THREE.Vector3(0, 1, 0)
  const turn = -wallTurn(wall)
  const mesh = wallMesh(plan, wall, wallPaint(plan, wall, anisotropy))

  mesh.receiveShadow = true
  wallScene.add(mesh, trim(previewPlan, wall), opening(previewPlan, item))

  for (const neighbor of items) {
    if (neighbor === item) {
      continue
    }

    if (neighbor.wall === item.wall && isWallItem(neighbor)) {
      const drawn = neighbor.shape === ITEM_SHAPE.WallZone
        ? wallZone(plan, neighbor, anisotropy)
        : isMountedShape(neighbor.shape) ? hung(plan, neighbor) : opening(plan, neighbor)

      if (isLightOn(bare(neighbor), plan.finish.timeOfDay)) {
        switchOn(plan, neighbor, drawn, false)
      }

      wallScene.add(drawn)
    } else if (neighbor.wall == null && neighbor.shape !== ITEM_SHAPE.FloorZone && !isCeilingLight(neighbor.shape)) {
      const behind = neighbor.worktop ? behindUnit(previewPlan, neighbor) : OPEN_BEHIND
      const { away } = fromWall(plan, wall.index, neighbor.x, neighbor.y)
      const relative = turn - THREE.MathUtils.degToRad(neighbor.rotation)
      const halfDepth = (Math.abs(Math.sin(relative)) * neighbor.width + Math.abs(Math.cos(relative)) * neighbor.depth) / 2
      const against = away - halfDepth <= BUILDER.preview.wallFurnitureGap && seenFrom(plan, wall.index, neighbor.x, neighbor.y)

      if (against || behind.wall === wall.index) {
        wallScene.add(model(neighbor, behind, plan.finish.fittings))
      }
    }
  }

  wallScene.rotation.y = turn
  wallScene.position.set(-origin.x / 100, -plan.height / 2, -origin.y / 100).applyAxisAngle(axis, turn)

  return wallScene
}

/**
 * An object as 3D shows it: without its decorations, which only its photos have (the prompt names them).
 * @param item - The object.
 */
export function bare(item: PlanItem): PlanItem {
  return { ...item, decorations: [] }
}

/**
 * One object on the floor as a simple model, placed and turned as on the plan. An L-shaped one is two pieces: the run
 * along its back (with no arm where it meets the leg) and the leg at its right end (a chaise for a sofa); a P-shaped one
 * adds a wider chaise at the leg's front end.
 * @param item - The object.
 */
export function model(saved: PlanItem, behind: Behind, roomFittings: RoomFittings) {
  const item = bare(saved)
  const fittings = styledFittings(item, roomFittings)
  const family = catalogDesign(item.label, item.style)?.family
  const inward = family === "bedroomWardrobe" || family === "bedroomDesk"
  let group: THREE.Group

  if (hasParts(item)) {
    // Each part as its own piece, sized from the object's parts: the back run, the leg below it and a P's chaise.
    const { runDepth, legWidth, chaiseWidth, chaiseDepth } = partsOf(item)!
    const front = item.form === ITEM_FORM.PShaped ? chaiseDepth : 0
    const run = piece({ ...item, depth: runDepth }, { openRight: true, behind, fittings })
    const legLength = item.depth - runDepth - front

    group = new THREE.Group()
    run.position.z = -(item.depth - runDepth) / 200
    group.add(run)

    if (legLength > 0) {
      const side = piece({ ...item, width: inward ? legLength : legWidth, depth: inward ? legWidth : legLength }, { chaise: true, fittings })

      // The side run's doors or drawers face the inside of the L.
      side.rotation.y = inward ? -Math.PI / 2 : 0
      side.position.set((item.width - legWidth) / 200, 0, (runDepth - front) / 200)
      group.add(side)
    }

    if (front > 0) {
      const end = piece({ ...item, width: chaiseWidth, depth: front }, { chaise: true })

      end.position.set((item.width - chaiseWidth) / 200, 0, (item.depth - front) / 200)
      group.add(end)
    }

    // A leg on the left: the whole model mirrored across its middle (three.js turns the faces round for it).
    group.scale.x = legSide(item)
  } else {
    group = piece(item, { behind, fittings })
    dressSurface(group, item)
  }

  // Cabinet doors' grain runs up them.
  metricUvs(group, isCabinet(item))
  group.position.set(item.x / 100, 0, item.y / 100)
  group.rotation.y = -THREE.MathUtils.degToRad(item.rotation)

  return group
}

/** Each standing shape's model; any other shape is drawn as a box (`boxPiece`). */
const PIECES: Partial<Record<ItemShape, PieceBuilder>> = {
  [ITEM_SHAPE.Rounded]: roundedPiece,
  [ITEM_SHAPE.Cylinder]: cylinderPiece,
  [ITEM_SHAPE.Sofa]: sofaPiece,
  [ITEM_SHAPE.Bed]: bedPiece,
  [ITEM_SHAPE.Table]: tablePiece,
  [ITEM_SHAPE.Chair]: chairPiece,
  [ITEM_SHAPE.Rug]: rugPiece,
  [ITEM_SHAPE.Plant]: plantPiece,
  [ITEM_SHAPE.Lamp]: lampPiece,
  [ITEM_SHAPE.Staircase]: stairsPiece,
}

/**
 * An object's model of its shape around its middle, with real proportions: seats at sitting height, a mattress on a
 * bed frame, table tops on legs (a round top on a pedestal for a round table).
 * @param item - The object, or one piece of an L-shaped one.
 * @param options - For pieces of an L: `openRight` leaves out a sofa's right arm, `chaise` makes it a seat with one arm and no back;
 * `behind` is what a worktop's backsplash meets; `fittings`, how the room is fitted (a cabinet's fronts and handles, a sink, a basin).
 */
function piece(item: PieceItem, options: PieceOptions) {
  const kit = pieceKit(item, options)
  const { group, width, w, d, h, bodyHeight, waterfall, paint, style, darker, block, round, dimensions } = kit

  // Everything standing on the floor leaves a soft shade under it (a rug lies flat, and glass casts none).
  if (item.shape !== ITEM_SHAPE.Rug && item.form !== ITEM_FORM.GlassScreen && item.form !== ITEM_FORM.GlassCubicle) {
    const roundFoot = item.shape === ITEM_SHAPE.Cylinder || item.shape === ITEM_SHAPE.Plant || item.shape === ITEM_SHAPE.Lamp || isEllipticalTop(item.form)
    const onLegs = item.shape === ITEM_SHAPE.Table || item.shape === ITEM_SHAPE.Chair || item.label.toLowerCase().includes(BUILDER.stoolWord)

    group.add(contactShadow(width, d, roundFoot, onLegs))
  }

  // A kitchen unit's worktop lies on it; a leg of an L has no wall behind it, so only the run has a backsplash.
  if (item.worktop && !item.kitchen) {
    group.add(worktopModel(item.worktop, width, d, h, options.behind ?? OPEN_BEHIND, backsplashTilePattern(options.fittings, item.worktop), waterfall))
  }

  const picture = item.productId ? productTexture(item.productId) : null

  if (picture) {
    const cutoutMask = picture.userData.cutoutMask as THREE.Texture | undefined
    const photo = new THREE.MeshStandardMaterial({
      map: picture, roughness: 0.8, side: THREE.DoubleSide,
      alphaTest: cutoutMask ? PRODUCTS.cutout.alphaTest : 0,
    })

    const roundProduct = item.shape === ITEM_SHAPE.Cylinder
    const geometry = roundProduct ? new THREE.CylinderGeometry(0.5 * w, 0.5 * w, h, 32) : new THREE.PlaneGeometry(w, h)
    const display = block(w, h, d, 0, h / 2, roundProduct ? 0 : d / 2, photo, geometry)

    display.scale.z = roundProduct ? d / w : 1
    // Product photographs use the whole image once. Furniture grain uses metric UVs.
    display.userData.keepUvs = true
    display.userData.productPhoto = true
    display.userData.cutoutMask = cutoutMask
    photo.userData.guideColor = item.color

    return group
  }

  if (item.kitchen && options.fittings) {
    // A fitted kitchen: its modules side by side, a worktop over each run of base units (if it has one).
    const { worktop } = item
    const behind = options.behind ?? OPEN_BEHIND
    const tiles = backsplashTilePattern(options.fittings, worktop)

    kitchenRun(group, (part) => blockAdder(part, paint), item, { w: width, d, h }, options.fittings,
      (run, base, climb) => worktop ? worktopModel(worktop, run, d, base, behind, tiles, false, climb) : new THREE.Group())

    return group
  }

  if (extraModel(block, item, dimensions, paint) || closetFloorPreset(block, item, dimensions, paint) || laundryFloorPreset(block, item, dimensions, paint) || hallwayFloorPreset(block, item, dimensions, paint) || kidsFloorPreset(block, item, dimensions, paint) || officeFloorPreset(block, item, dimensions, paint) || diningFloorPreset(block, item, dimensions, paint) || bathroomFloorPreset(block, item, dimensions, paint, options.fittings) || coffeeTablePreset(block, item, dimensions, paint) || mediaStandPreset(block, item, dimensions, paint)
    || bedroomFloorPreset(block, item, dimensions, paint) || livingFloorPreset(block, item, dimensions, paint) || kitchenFurniture(block, item, dimensions, paint)
    || kitchenAppliance(block, item, { ...dimensions, h: bodyHeight }, paint)
    || (options.fittings && kitchenIsland(block, item, { ...dimensions, h: bodyHeight }, paint, options.fittings))) {
    return group
  }

  if (item.form === ITEM_FORM.Round && item.shape === ITEM_SHAPE.Rug) {
    round(w, 0.01, d, 0.005)

    if (style) {
      round(w * 0.90, 0.002, d * 0.90, 0.011, 0.5, 0.5, darker)
      round(w * 0.86, 0.002, d * 0.86, 0.013)
    }

    return group
  }

  if (item.form === ITEM_FORM.GlassScreen || item.form === ITEM_FORM.GlassCubicle) {
    // A shower's glass: a low tray, clear panes on its front (part of it for a screen) and its right, a thin post at the front pane's end.
    const tray = 0.05
    const glass = new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, depthWrite: false })
    const metal = new THREE.MeshStandardMaterial({ color: BUILDER.scene.metal, roughness: 0.35, metalness: 0.8 })
    const screen = item.form === ITEM_FORM.GlassScreen
    const front = screen ? w * 0.6 : w
    const thin = 0.01

    block(w, tray, d, 0, tray / 2, 0)
    block(front, h - tray, thin, -w / 2 + front / 2, tray + (h - tray) / 2, d / 2 - thin / 2, glass).castShadow = false
    block(0.02, h - tray, 0.02, -w / 2 + front - 0.01, tray + (h - tray) / 2, d / 2 - 0.01, metal)

    if (!screen) {
      block(thin, h - tray, d, w / 2 - thin / 2, tray + (h - tray) / 2, 0, glass).castShadow = false
    }

    return group
  }

  const draw = PIECES[item.shape] ?? boxPiece

  draw(kit)

  return group
}
