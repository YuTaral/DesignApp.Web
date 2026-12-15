import * as THREE from "three"
import { LAMP_SHADE } from "../models/decor-3d"
import { BUILDER, ITEM_SHAPE, STYLE_DETAILS, PLAN_SIDE, TIME_OF_DAY } from "@/lib/constants"
import { type Plan, type PlanItem } from "../types"
import { ceilingDesign } from "../models/living-room-light-models"
import { isCeilingLight, spotGrid, trackHeads } from "../room/lights"
import { blockAdder, material } from "../models/blocks-3d"
import { metricUvs, printTexture, surface } from "./look-3d"
import { isWallItem } from "../room/builder-store"
import { wallOf } from "../room/room-outline"
import { placer } from "./openings-3d"

/**
 * A light on the ceiling as a simple model, at its place on the plan and turned as there: a pendant's cord and shade
 * (a glass case round its bulb when it is a lantern or bell jar, a clear sphere when a glass globe), a chandelier's ring
 * of candle lights (rods bursting from its middle when a starburst, bulbs along a bar when linear), a flush lamp (round, or square when its name says so), recessed spotlights over
 * its size (a row or grid, see `spotGrid`), or a rail with spot heads along it (`trackHeads`). Its bulbs or shade glow
 * in the room's light color when it is on (see `switchOn` for the light it gives), and only a little when it is off.
 * @param plan - The room, for its ceiling's height and light color.
 * @param item - The ceiling light: its width and depth across, its height how far down it reaches.
 * @param on - Whether it is switched on.
 * @returns Its model, in metres, its middle at the light's place on the plan.
 */
export function ceilingFixture(plan: Plan, item: PlanItem, on: boolean) {
  const L = BUILDER.scene.lights
  const group = new THREE.Group()
  const top = plan.height
  const [w, d, drop] = [item.width / 100, item.depth / 100, Math.min(item.height / 100, plan.height - 0.1)]
  const tone = L.tones[plan.finish.tone]
  // A shade in its own material's look (linen, rattan, opal glass, chrome...), open below: seen from under it, its inside shows.
  const style = item.style && STYLE_DETAILS[item.style]
  const shadeMaterial = surface(item.color, item.material, item.sheen)
  // Its frame (a lantern's cap and ring, a chandelier's ring) in the metal picked, else dark metal.
  const metal = BUILDER.metalWords.test(item.material ?? "") ? surface(item.color, item.material, null) : style ? surface(style.trim, style.finish, null) : material(L.metal)

  shadeMaterial.side = THREE.DoubleSide
  const glow = new THREE.MeshStandardMaterial({ color: on ? tone : item.color, emissive: tone, emissiveIntensity: on ? L.glow : L.off })
  const glass = new THREE.MeshStandardMaterial({ color: BUILDER.scene.glass, transparent: true, opacity: L.lantern.glass, roughness: 0.05, side: THREE.DoubleSide })
  const put = placer(group)

  if (ceilingDesign(blockAdder(group, shadeMaterial), item, top, drop, shadeMaterial, metal, glow, plan.finish.ceilingColor)) {
    metricUvs(group)
    group.position.set(item.x / 100, 0, item.y / 100)
    group.rotation.y = -THREE.MathUtils.degToRad(item.rotation)

    return group
  }

  switch (item.shape) {
    case ITEM_SHAPE.PendantLight: {
      const radius = Math.max(w, d) / 2
      const height = Math.min(drop * L.pendant.shadeShare, radius * 1.2)

      if (BUILDER.lanternWords.test(item.label) || BUILDER.glassGlobeWords.test(item.label)) {
        // A glass case round a bulb, hung from a metal cap: a lantern's cylinder (a bell jar's narrows to the top), or a sphere.
        const tall = Math.min(drop * 0.6, Math.max(height, radius * 2))
        const middle = top - drop + tall / 2
        const globe = BUILDER.glassGlobeWords.test(item.label)

        put(new THREE.CylinderGeometry(L.pendant.cord, L.pendant.cord, Math.max(0.01, drop - tall)), metal, 0, top - (drop - tall) / 2, 0)
        put(globe ? new THREE.SphereGeometry(radius, 24, 16) : new THREE.CylinderGeometry(/bell/i.test(item.label) ? radius * 0.55 : radius, radius, tall, 24, 1, true), glass, 0, middle, 0)
        put(new THREE.CylinderGeometry(radius * 0.4, radius * (globe ? 0.4 : 1.05), tall * L.lantern.cap, 24), metal, 0, top - drop + tall - (tall * L.lantern.cap) / 2, 0)

        if (!globe) {
          put(new THREE.TorusGeometry(radius, 0.008, 8, 32), metal, 0, top - drop, 0).rotation.x = Math.PI / 2
        }

        put(new THREE.SphereGeometry(radius * 0.25, 16, 12), glow, 0, middle, 0)
        break
      }

      put(new THREE.CylinderGeometry(L.pendant.cord, L.pendant.cord, Math.max(0.01, drop - height)), metal, 0, top - (drop - height) / 2, 0)
      put(new THREE.CylinderGeometry(radius * 0.25 * (style?.profile ?? 1), radius, height, 32, 1, true), shadeMaterial, 0, top - drop + height / 2, 0)
      put(new THREE.SphereGeometry(radius * 0.3, 16, 12), glow, 0, top - drop + radius * 0.25, 0)
      break
    }

    case ITEM_SHAPE.Chandelier: {
      const ring = (Math.max(w, d) / 2) * (1 - L.chandelier.ringShare / 2)
      const { arms, candle } = L.chandelier

      if (BUILDER.starburstWords.test(item.label)) {
        // Rods bursting from a ball in all directions, evenly spread (a golden-angle spiral), a small bulb at each tip.
        const { rods, bulb } = L.starburst
        const reach = Math.max(w, d) / 2 - bulb
        const middle = top - drop + reach + bulb
        const rodMaterial = style ? metal : material(item.color, 0.4)

        put(new THREE.CylinderGeometry(0.008, 0.008, top - middle), metal, 0, (top + middle) / 2, 0)
        put(new THREE.SphereGeometry(0.04, 16, 12), rodMaterial, 0, middle, 0)

        for (let r = 0; r < rods; r++) {
          const y = 1 - (2 * (r + 0.5)) / rods
          const around = Math.sqrt(1 - y * y)
          const turn = r * Math.PI * (3 - Math.sqrt(5))
          const tip = new THREE.Vector3(Math.cos(turn) * around, y, Math.sin(turn) * around).multiplyScalar(reach)
          const rod = put(new THREE.CylinderGeometry(0.004, 0.004, reach), rodMaterial, tip.x / 2, middle + tip.y / 2, tip.z / 2)

          rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().normalize())
          put(new THREE.SphereGeometry(bulb, 10, 8), glow, tip.x, middle + tip.y, tip.z)
        }

        break
      }

      if (BUILDER.linearWords.test(item.label)) {
        // A bar on two rods, its bulbs hanging evenly along it.
        const bar = top - drop + candle * 3

        put(new THREE.BoxGeometry(w, 0.025, Math.max(0.03, d * 0.3)), metal, 0, bar, 0)

        for (const side of [-1, 1]) {
          put(new THREE.CylinderGeometry(0.004, 0.004, top - bar), metal, (side * w) / 3, (top + bar) / 2, 0)
        }

        for (let b = 0; b < L.linear.bulbs; b++) {
          put(new THREE.SphereGeometry(candle * 1.2, 12, 10), glow, -w / 2 + (w * (b + 0.5)) / L.linear.bulbs, bar - candle * 2, 0)
        }

        break
      }

      put(new THREE.CylinderGeometry(0.008, 0.008, drop), metal, 0, top - drop / 2, 0)
      put(new THREE.TorusGeometry(ring, 0.012, 8, 48), metal, 0, top - drop, 0).rotation.x = Math.PI / 2

      for (let arm = 0; arm < arms; arm++) {
        const turn = (arm / arms) * Math.PI * 2

        put(new THREE.SphereGeometry(candle, 12, 10), glow, Math.cos(turn) * ring, top - drop + candle, Math.sin(turn) * ring)
      }

      break
    }

    case ITEM_SHAPE.CeilingLamp: {
      const geometry = /square/i.test(item.label) ? new THREE.BoxGeometry(w, drop, d) : new THREE.CylinderGeometry(w / 2, (w / 2) * 0.9, drop, 40)

      put(geometry, glow, 0, top - drop / 2, 0)

      const rim = put(geometry.clone(), metal, 0, top - drop * 0.18, 0)

      rim.scale.set(1.015, 0.36 * (style?.profile ?? 1), 1.015)
      break
    }

    case ITEM_SHAPE.Spotlight: {
      const { across, deep } = spotGrid(item)

      for (let c = 0; c < across; c++) {
        for (let r = 0; r < deep; r++) {
          const x = across === 1 ? 0 : -w / 2 + (c * w) / (across - 1)
          const z = deep === 1 ? 0 : -d / 2 + (r * d) / (deep - 1)

          put(new THREE.CylinderGeometry(L.spot.radius * 1.2, L.spot.radius * 1.2, 0.014, 32), metal, x, top - 0.005, z)
          put(new THREE.CylinderGeometry(L.spot.radius, L.spot.radius, 0.01, 24), glow, x, top - 0.011, z)
        }
      }

      break
    }

    default: {
      const { rail, can } = L.track
      const heads = trackHeads(item)

      put(new THREE.BoxGeometry(w, rail, rail), metal, 0, top - rail / 2, 0)

      for (let s = 0; s < heads; s++) {
        const x = -w / 2 + (w * (s + 0.5)) / heads

        put(new THREE.CylinderGeometry(can, can * 0.8, can * 2.4, 16), metal, x, top - rail - can * 1.2, 0).rotation.z = (s % 2 === 0 ? 1 : -1) * 0.35
        put(new THREE.CircleGeometry(can * 0.75, 16), glow, x, top - rail - can * 2.45, 0).rotation.x = Math.PI / 2
      }

      break
    }
  }

  group.position.set(item.x / 100, 0, item.y / 100)
  group.rotation.y = -THREE.MathUtils.degToRad(item.rotation)

  return group
}

/**
 * The room viewer's presentation lighting, shared by furniture, finishes, fittings and uploaded products.
 * The room's sun and fixtures still cast the shadows. The extra key and reflections follow its time of day.
 */
export function roomDetailLight(scene: THREE.Scene, plan: Plan) {
  for (const light of scene.children) {
    if (light instanceof THREE.HemisphereLight) {
      light.intensity *= BUILDER.scene.roomDetail.sky
      windowFill(light, plan)
    } else if (light instanceof THREE.DirectionalLight && light.castShadow) {
      fitRoomShadow(light, new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(plan.width, plan.height, plan.length)))
    }
  }

  return detailKey(scene, plan)
}

/**
 * The viewer's extra key light and reflections, which follow a room's time of day, and the art in its frames.
 * @param scene - The scene to light.
 * @param plan - The room whose time of day it takes.
 * @returns The key light, to aim with `aimRoomDetail`.
 */
export function detailKey(scene: THREE.Scene, plan: Plan) {
  const settings = BUILDER.scene.roomDetail
  const daylight = BUILDER.scene.moods[plan.finish.timeOfDay].sky / BUILDER.scene.moods.Midday.sky
  const key = new THREE.DirectionalLight(BUILDER.scene.sky, settings.key * daylight)

  scene.environmentIntensity += settings.reflection * daylight
  scene.add(key)
  showPrints(scene)

  return key
}

/** Bias diffuse skylight toward the largest opening without a point reflection or an additional light. */
function windowFill(light: THREE.HemisphereLight, plan: Plan) {
  const pane = plan.items.filter((item) => item.shape === ITEM_SHAPE.Window)
    .sort((a, b) => b.width * b.height - a.width * a.height)[0]

  if (!pane || !isWallItem(pane)) {
    return
  }

  const { nx, ny } = wallOf(plan, pane.wall)
  const weight = Math.min(1, pane.width * pane.height / 16000)

  light.position.set(-nx * weight, 1, -ny * weight).normalize()
}

/** Give each framed panel its own art without altering mirrors, televisions, ID masks or photo references. */
export function showPrints(root: THREE.Object3D) {
  let index = 0

  root.traverse((part) => {
    if (part instanceof THREE.Mesh && part.userData.content && part.material instanceof THREE.MeshStandardMaterial && part.material.userData.print) {
      const face = part.material.clone()

      face.map = printTexture(index++)
      face.color.setScalar(1)
      part.material.dispose()
      part.material = face
    }
  })
}

/** Fits the existing shadow map to the room (or floor) in light space, so more of its texels cover object details. */
export function fitRoomShadow(light: THREE.DirectionalLight, room: THREE.Box3) {
  const shadow = light.shadow
  const bounds = room.clone()

  light.updateMatrixWorld()
  light.target.updateMatrixWorld()
  shadow.updateMatrices(light)
  bounds.applyMatrix4(shadow.camera.matrixWorldInverse).expandByScalar(BUILDER.scene.roomDetail.shadowMargin)
  Object.assign(shadow.camera, { left: bounds.min.x, right: bounds.max.x, bottom: bounds.min.y, top: bounds.max.y })
  shadow.camera.updateProjectionMatrix()
}

/** Points the fill across the visible faces. The fill has no shadow and creates no new shadow maps. */
export function aimRoomDetail(light: THREE.DirectionalLight | null, view: THREE.Camera) {
  light?.position.set(...BUILDER.scene.roomDetail.offset).applyQuaternion(view.quaternion)
}

/**
 * Where the sun stands, from the time of day and where north is on the plan (as in the northern half of the world): out
 * past the room's east side in the morning, its south side at midday and its west side at golden hour, low then and high
 * at midday; in the evening in front of the room, for the faint light from outside.
 * @param plan - The room.
 */
export function sunAt(plan: Plan) {
  const { width, length, height, finish } = plan
  const S = BUILDER.scene.sun
  // The compass runs clockwise from north as the plan's sides do from its back: east is one side on from north.
  const compass = { [TIME_OF_DAY.Morning]: 1, [TIME_OF_DAY.Midday]: 2, [TIME_OF_DAY.GoldenHour]: 3 } as Record<string, number | undefined>
  const point = compass[finish.timeOfDay]
  const side = point === undefined ? 2 : (point + Object.values(PLAN_SIDE).indexOf(finish.north)) % 4
  // Out from the room's middle past its back, right, front or left side.
  const [dx, dz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side]
  const out = Math.max(width, length) * S.out
  const up = finish.timeOfDay === TIME_OF_DAY.Midday ? S.high : S.low

  return new THREE.Vector3(width / 2 + dx * out, height * up, length / 2 + dz * out)
}

/**
 * Lights an object that is on: its shade or bulb glows in the room's light color, or a glowing stand-in on top of a
 * piece that has neither; and, when `shines`, a point light there lights the room. A lamp that is only one of its
 * decorations gives no light here. Everything is added to the object's own model, so it moves and turns with it.
 * @param plan - The room.
 * @param item - The object, which gives light and is on.
 * @param drawn - Its model.
 * @param shines - Whether it may light the room (there are lights left to spend).
 * @returns Whether it lights the room.
 */
export function switchOn(plan: Plan, item: PlanItem, drawn: THREE.Object3D, shines: boolean) {
  const L = BUILDER.scene.lights
  const tone = L.tones[plan.finish.tone]
  const glow = new THREE.MeshStandardMaterial({ color: tone, emissive: tone, emissiveIntensity: L.glow })
  const [w, h, d, bottom] = [item.width / 100, item.height / 100, Math.max(item.depth, 1) / 100, item.elevation / 100]
  const label = item.label.toLowerCase()
  // Where the light comes from, in the model's own place: under a ceiling light, in a lamp's shade, out from a hung light, under lit cabinets, or over a piece with a lamp on it.
  let at: THREE.Vector3
  let power: { intensity: number; distance: number } = L.lamp

  if (isCeilingLight(item.shape)) {
    const { across, deep } = spotGrid(item)
    const many = item.shape === ITEM_SHAPE.Spotlight ? across * deep : item.shape === ITEM_SHAPE.TrackLight ? trackHeads(item) : 1

    at = new THREE.Vector3(0, plan.height - h - 0.05, 0)
    power = { intensity: L.ceiling.intensity * Math.min(Math.sqrt(many), L.ceiling.most), distance: L.ceiling.distance }
  } else if (item.shape === ITEM_SHAPE.Lamp) {
    // The shade (the model's last part) glows.
    const shadeMesh = drawn.children.at(-1)

    if (shadeMesh instanceof THREE.Mesh) {
      shadeMesh.material = glow
    }

    at = new THREE.Vector3(0, h * 0.85, 0)
  } else if (isWallItem(item) && BUILDER.lightWords.test(label)) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, h, 0.12) / 2, 16, 12), glow)

    bulb.position.set(0, bottom + h / 2, d + 0.02)
    drawn.add(bulb)
    at = new THREE.Vector3(0, bottom + h / 2, d + 0.15)
  } else {
    // A selected lamp follows its parent. Keep the existing fallback for custom light descriptions.
    const shade = drawn.getObjectByName(LAMP_SHADE)

    if (shade instanceof THREE.Mesh && shade.material instanceof THREE.MeshStandardMaterial) {
      shade.material.emissive.set(tone)
      shade.material.emissiveIntensity = L.glow
      at = drawn.worldToLocal(shade.getWorldPosition(new THREE.Vector3()))
    } else {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(L.tableLamp.radius, 16, 12), glow)

      bulb.position.set(0, h + L.tableLamp.above, 0)
      drawn.add(bulb)
      at = bulb.position.clone()
    }

    power = { intensity: L.lamp.intensity * L.tableLamp.share, distance: L.lamp.distance }
  }

  if (!shines) {
    return false
  }

  const light = new THREE.PointLight(tone, power.intensity, power.distance, 2)

  light.position.copy(at)
  drawn.add(light)

  return true
}
