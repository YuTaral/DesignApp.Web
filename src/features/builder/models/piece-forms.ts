import * as THREE from "three"

import { OBJECT_STYLE, BUILDER, KITCHEN_SINK } from "@/lib/constants"
import { material } from "./blocks-3d"
import { applianceFront, basinModel, builtInAppliances, cabinetFront, drawerFront, hobModel, shelfModel, sinkModel } from "./cabinet-3d"
import { catalogDesign } from "../catalog/catalog-designs"
import { isCabinet } from "../room/fittings"
import { shade } from "../scene/floor-texture"
import { shadePreset } from "./living-room-light-models"
import { type PieceKit } from "./piece-kit"
import { plantModel } from "./plant-3d"
import { tabletopGeometry } from "./table-top-3d"

/* The models of the other standing shapes: rounded and round pieces, tables, rugs, plants, lamps and boxes (see `piece` in scene-3d.ts). */

/**
 * A rounded piece (a pouf, an ottoman): a low upholstered body on a recessed base, with a welted seat.
 * @param kit - The piece's kit.
 */
export function roundedPiece(kit: PieceKit) {
  const { w, d, h, darker, soft, padded } = kit

  // A low upholstered body, recessed base and a separate seat with a welt around its edge.
  const base = h * 0.13
  const pad = h * 0.24

  padded(w * 0.86, base, d * 0.86, 0, base / 2, 0, base / 8, darker)
  soft(w, h - base - pad, d, 0, (h + base - pad) / 2, 0)
  padded(w, pad, d, 0, h - pad / 2, 0, pad * 0.38)
}

/**
 * A round piece: a round table on its pedestal, a stool on legs, or a plain drum.
 * @param kit - The piece's kit.
 */
export function cylinderPiece(kit: PieceKit) {
  const { item, w, d, h, darker, block, round } = kit

  if (BUILDER.tableWords.test(item.label)) {
    // A round table: its top on a pedestal with a wide foot, so it reads as a table rather than a drum.
    const top = Math.min(0.04, h * 0.08)

    round(w, top, d, h - top / 2)
    round(0.1, h - top, 0.1, (h - top) / 2, 0.5, 0.5, darker)
    round(w * 0.45, 0.03, d * 0.45, 0.015, 0.5, 0.5, darker)

    return
  }

  if (!item.label.toLowerCase().includes(BUILDER.stoolWord)) {
    // A darker rim marks its top, so its height reads (a plain cylinder came out taller in photos).
    const rim = Math.min(0.03, h * 0.08)

    round(w, h - rim, d, (h - rim) / 2)
    round(w * 1.02, rim, d * 1.02, h - rim / 2, 0.5, 0.5, darker)

    return
  }

  // A stool: a round seat on four slightly splayed legs joined by a footrest ring, so it reads as a stool.
  const seat = Math.min(0.05, h * 0.1)

  round(w, seat, d, h - seat / 2)
  const leg = Math.min(0.03, w / 10)

  for (let i = 0; i < 4; i++) {
    const turn = Math.PI / 4 + (i * Math.PI) / 2
    const [dx, dz] = [Math.cos(turn) * (w / 2 - leg) * 0.8, Math.sin(turn) * (d / 2 - leg) * 0.8]
    const post = block(leg, h - seat, leg, dx, (h - seat) / 2, dz, darker, new THREE.CylinderGeometry(0.5, 0.5, 1, 12))

    post.scale.set(leg, h - seat, leg)
    post.rotation.set(Math.sin(turn) * 0.06, 0, -Math.cos(turn) * 0.06)
  }

  const ring = block(1, 1, 1, 0, h * 0.35, 0, darker, new THREE.TorusGeometry(0.5, 0.04, 8, 32))

  ring.scale.set(w * 0.8, w * 0.8, w * 0.8)
  ring.rotation.x = Math.PI / 2
}

/**
 * A table: its top, in its outline, on legs, a pedestal or a trestle.
 * @param kit - The piece's kit.
 */
export function tablePiece(kit: PieceKit) {
  const { item, w, d, h, paint, style, darker, block, round, padded, taperedLegs } = kit

  // A top with softened edges on an apron (a low table has none) and four legs narrowing to the floor.
  const top = Math.min(0.04, h * 0.08)
  const leg = Math.min(0.055, w / 6, d / 6)
  const inset = Math.min(0.04, w / 12, d / 12)
  const apron = h > 0.6 ? Math.min(0.08, h * 0.1) : 0
  const outline = tabletopGeometry(item.form, w, d, top)

  if (outline) {
    const base = Math.min(w, d)
    block(w, top, d, 0, h - top / 2, 0, paint, outline)
    round(Math.min(0.08, base * 0.25), h - top, Math.min(0.08, base * 0.25), (h - top) / 2, 0.5, 0.5, style ? darker : paint)
    round(base * 0.5, 0.03, base * 0.5, 0.015)

    return
  }

  padded(w, top, d, 0, h - top / 2, 0, 0.008)
  taperedLegs(h - top, leg, inset, style ? darker : paint)

  if (apron > 0) {
    const [span, deep] = [w - 2 * inset - leg, d - 2 * inset - leg]

    block(span, apron, 0.02, 0, h - top - apron / 2, -deep / 2)
    block(span, apron, 0.02, 0, h - top - apron / 2, deep / 2)
    block(0.02, apron, deep, -span / 2, h - top - apron / 2, 0)
    block(0.02, apron, deep, span / 2, h - top - apron / 2, 0)
  }
}

/**
 * A rectangular rug, with a border in the style chosen.
 * @param kit - The piece's kit.
 */
export function rugPiece(kit: PieceKit) {
  const { w, d, style, darker, block } = kit

  block(w, 0.01, d, 0, 0.005, 0)

  if (style) {
    const band = Math.min(w, d) * 0.018 * style.profile

    for (const side of [-1, 1]) {
      block(w * 0.90, 0.002, band, 0, 0.011, side * d * 0.45, darker)
      block(band, 0.002, d * 0.90, side * w * 0.45, 0.011, 0, darker)
    }
  }
}

/**
 * A potted plant, grown from the object's size so no two look the same.
 * @param kit - The piece's kit.
 */
export function plantPiece(kit: PieceKit) {
  const { item, w, d, h, style, darker, block } = kit

  plantModel(block, { width: w, height: h, depth: d }, item.color, Math.round(item.width * 13 + item.height * 7 + item.depth), style ? darker : undefined, catalogDesign(item.label, item.style)?.index)
}

/**
 * A floor or table lamp: its base, stem and shade.
 * @param kit - The piece's kit.
 */
export function lampPiece(kit: PieceKit) {
  const { item, w, d, h, paint, style, darker, block, round } = kit

  const shadeHeight = Math.min(0.35, h * 0.25)

  const frame = style ? darker : paint
  const shadeY = h - shadeHeight / 2
  const arc = /arc/i.test(item.label)
  const shadeX = arc ? w * 0.29 : 0
  const shadeW = arc ? w * 0.42 : w
  const baseX = arc ? -w * 0.32 : 0

  if (/tripod/i.test(item.label)) {
    for (let leg = 0; leg < 3; leg++) {
      const turn = leg * Math.PI * 2 / 3
      const foot = new THREE.Vector3(Math.cos(turn) * w * 0.46, 0, Math.sin(turn) * d * 0.46)
      const apex = new THREE.Vector3(0, shadeY, 0)
      const axis = apex.clone().sub(foot)
      const middle = foot.clone().lerp(apex, 0.5)
      const post = block(1, 1, 1, middle.x, middle.y, middle.z, frame, new THREE.CylinderGeometry(0.012, 0.022, axis.length(), 12))

      post.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize())
    }
  } else {
    const base = round(arc ? w * 0.32 : w * 0.6, 0.03, d * 0.6, 0.015, 0.5, 0.5, frame)
    const stem = new THREE.CatmullRomCurve3([
      new THREE.Vector3(baseX, 0.03, 0), new THREE.Vector3(baseX, h * 0.55, 0),
      new THREE.Vector3(arc ? (baseX + shadeX) / 2 : 0, arc ? h * 0.95 : h * 0.72, 0), new THREE.Vector3(shadeX, arc ? h - 0.015 : shadeY, 0),
    ])

    base.position.x = baseX
    block(1, 1, 1, 0, 0, 0, frame, new THREE.TubeGeometry(stem, 32, 0.014, 10, false))
  }

  const design = catalogDesign(item.label, item.style)

  if (design?.family === "lamp") {
    shadePreset(block, { width: shadeW, height: shadeHeight, depth: d, x: shadeX, y: shadeY, z: 0 }, design.index, paint, material("#FFF1D5"))

    return
  }

  const shadeLook = paint.clone()

  shadeLook.side = THREE.DoubleSide
  const shadeMesh = block(1, 1, 1, shadeX, shadeY, 0, shadeLook, new THREE.CylinderGeometry(0.35 * (style?.profile ?? 1), 0.5, 1, 48, 1, true))

  shadeMesh.scale.set(shadeW, shadeHeight, d)
  block(1, 1, 1, shadeX, shadeY - shadeHeight * 0.12, 0, material("#FFF1D5"), new THREE.SphereGeometry(Math.min(shadeW, d, shadeHeight) * 0.20, 16, 12))
}

/**
 * Any other standing object: a box shaped by what its label names (a bench, a fireplace, a cabinet with its fronts, shelves, a vanity...).
 * @param kit - The piece's kit.
 */
export function boxPiece(kit: PieceKit) {
  const { item, options, group, w, d, h, bodyHeight, paint, style, darker, block, padded, taperedLegs } = kit

  // Several catalog pieces share a rectangular plan footprint but have distinct silhouettes in elevation.
  if (/bench|square side table/i.test(item.label)) {
    const seat = Math.min(0.10, h * 0.18)

    taperedLegs(h - seat, Math.min(0.055, w * 0.1, d * 0.1), Math.min(0.04, d * 0.08), darker)
    padded(w, seat, d, 0, h - seat / 2, 0, seat * 0.18)

    return
  }

  if (/hanging rail|coat stand|towel rail/i.test(item.label)) {
    const upright = Math.min(w, d, h) * 0.06
    const reach = w * 0.84

    for (const side of [-1, 1]) {
      block(upright, h, upright, side * reach / 2, h / 2, 0, darker)
      padded(upright * 2, upright, d, side * reach / 2, upright / 2, 0, upright / 3)
    }

    block(reach, upright, upright, 0, h - upright, 0)

    return
  }

  if (/fireplace/i.test(item.label)) {
    const jamb = w * 0.15
    const opening = h * 0.67

    for (const side of [-1, 1]) {
      block(jamb, opening, d, side * (w - jamb) / 2, opening / 2, 0)
    }

    block(w, h - opening, d, 0, (h + opening) / 2, 0)
    block(w - 2 * jamb, opening, d * 0.12, 0, opening / 2, -d * 0.43, material("#302B28"))
    padded(w, h * 0.06, d, 0, h * 0.03, 0, 0.01, darker)

    return
  }

  if (/washing machine|washer|dishwasher|fridge|refrigerator|cooker/i.test(item.label)) {
    const glass = new THREE.MeshStandardMaterial({ color: "#283136", metalness: 0.48, roughness: 0.19 })
    const front = d / 2

    padded(w, h, d, 0, h / 2, 0, 0.018)
    block(w * 0.90, h * 0.09, 0.012, 0, h * 0.91, front, darker)

    if (/wash(?:ing machine|er)/i.test(item.label) && !/dish/i.test(item.label)) {
      const radius = Math.min(w * 0.34, h * 0.28)
      const door = block(1, 1, 1, 0, h * 0.48, front + 0.012, glass, new THREE.CircleGeometry(radius, 48))
      const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.10, 12, 48), darker)

      rim.position.copy(door.position)
      group.add(rim)
    } else {
      block(w * 0.92, h * 0.74, 0.014, 0, h * 0.44, front, /cooker/i.test(item.label) ? glass : paint)
      block(w * 0.52, h * 0.022, 0.035, 0, h * 0.78, front + 0.018, darker)
    }

    return
  }

  // Under a worktop the unit stops at its underside, so the two never share a face (they would flicker).
  const body = bodyHeight
  // Fitted cabinetry, and furniture with doors or drawers (a wardrobe, a nightstand), gets its fronts.
  const fitted = !!options.fittings && (isCabinet(item) || BUILDER.frontedWords.test(item.label))
  // Fitted cabinetry stands on a plinth set back under its doors.
  const plinth = fitted ? Math.min(BUILDER.scene.fittings.plinth.height, body * 0.15) : 0

  if (!fitted && BUILDER.shelfWords.test(item.label)) {
    // Only populate an open shelf when books were selected.
    shelfModel(block, { width: w, height: h, depth: d }, paint, Math.round(item.width * 31 + item.height * 17 + item.depth), BUILDER.bookWords.test(item.label) && !!item.decorations?.includes("books"))

    return
  }

  padded(w, body - plinth, d, 0, plinth + (body - plinth) / 2, 0, 0.009 * (style?.profile ?? 1))

  if (plinth > 0) {
    const { inset, shade: darker } = BUILDER.scene.fittings.plinth

    block(w, plinth, d - inset, 0, plinth / 2, -inset / 2, material(shade(item.color, darker)))
  }

  // An island on legs has a square post at each corner, standing a little proud of its sides.
  for (const [sx, sz] of BUILDER.islandLegWords.test(item.label) ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : []) {
    const { post } = BUILDER.scene.island

    block(post, body, post, sx * (w / 2 - post / 2 + 0.01), body / 2, sz * (d / 2 - post / 2 + 0.01))
  }

  // Fitted cabinetry gets its fronts and handles (around its built-in oven or microwave), a sink unit its sink and
  // tap, a unit with a hob its hob, a vanity its basin.
  if (options.fittings && fitted) {
    const tall = !item.worktop && h > 1.2
    const farmhouse = item.worktop && BUILDER.sinkWords.test(item.label) && options.fittings.sink === KITCHEN_SINK.Farmhouse
    // Lower the doors and pulls below the exposed apron of a butler sink.
    const apron = farmhouse ? Math.max(0, Math.min(body * 0.4, BUILDER.scene.fittings.sink.apron - (h - body) + 0.014)) : 0
    const face = { width: w, bottom: plinth, top: body - 0.01 - apron, front: d / 2 }
    const appliances = builtInAppliances(item.label)

    if (appliances.length > 0) {
      applianceFront(block, face, item.color, options.fittings, appliances, tall)
    } else if (BUILDER.drawerWords.test(item.label)) {
      drawerFront(block, face, item.color, options.fittings)
    } else {
      cabinetFront(block, face, item.color, options.fittings, tall ? "tall" : "base")
    }
  }

  if (BUILDER.openShelfWords.test(item.label)) {
    // An open bay at the right end of its front, over the fronts: a dark recess with shelves across it.
    const { bayShare, bay, shelves } = BUILDER.scene.island
    const width = Math.min(bay, w * bayShare)
    const [x, inner] = [w / 2 - width / 2, body - plinth - 0.04]

    block(width - 0.03, inner, 0.012, x, plinth + 0.02 + inner / 2, d / 2 + 0.008, material(shade(item.color, 0.45)))

    for (let shelf = 1; shelf <= shelves; shelf++) {
      block(width - 0.03, 0.022, 0.03, x, plinth + 0.02 + (inner * shelf) / (shelves + 1), d / 2 + 0.02)
    }
  }

  if (options.fittings && item.worktop && BUILDER.sinkWords.test(item.label)) {
    sinkModel(block, { width: w, depth: d, top: h }, options.fittings, {
      double: /double sink/i.test(item.label), drainboard: item.style === OBJECT_STYLE.DrainboardSink,
      ledge: item.style === OBJECT_STYLE.WorkstationSink, slimRim: item.style === OBJECT_STYLE.GooseneckSink,
    })
  }

  if (options.fittings && item.worktop && isCabinet(item) && BUILDER.hobWords.test(item.label)) {
    hobModel(block, { width: w, depth: d, top: h })
  }

  if (options.fittings && BUILDER.vanityWords.test(item.label)) {
    basinModel(block, { width: w, depth: d, top: h }, options.fittings)
  }
}
