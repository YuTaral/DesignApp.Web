import * as THREE from "three"

import { BUILDER, type Sheen, type SurfaceTexture } from "@/lib/constants"
import { seeded } from "./floor-texture"

/** A texture's side, in pixels. */
const TEXTURE_SIZE = 256

/** The textures painted so far, by kind; painted once and shared by every scene (never freed, see `isShared`). */
const painted = new Map<string, THREE.Texture>()

/**
 * The look of an object's material in 3D: its color under the fine texture of its family (wood grain, a weave, marble's
 * veins), as rough and metallic as the family is (see `BUILDER.scene.looks`); velvet gets a soft sheen. Its own sheen,
 * when picked, sets how rough it is. A textured look's meshes need texture coordinates in metres (`metricUvs`).
 * @param color - Its color.
 * @param made - What it is made of; empty for none (plain).
 * @param sheen - Its sheen, if picked.
 */
export function surface(color: string, made: string | null | undefined, sheen: Sheen | null | undefined) {
  const name = (made ?? "").toLowerCase()
  const family = name ? BUILDER.scene.looks.find((look) => look.words.some((word) => name.includes(word.toLowerCase()))) : undefined
  const roughness = sheen ? BUILDER.scene.sheen[sheen] : (family?.roughness ?? BUILDER.scene.sheen.plain)
  const map = family?.texture ? texture(family.texture, family.tile) : null
  const base = { color: new THREE.Color(color), roughness, metalness: family?.metalness ?? 0, map }

  if (family && "velvet" in family && family.velvet) {
    return new THREE.MeshPhysicalMaterial({ ...base, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#FFFFFF"), 0.35) })
  }

  return new THREE.MeshStandardMaterial(base)
}

/**
 * Gives every mesh under an object with a textured look texture coordinates in metres, projected from the side each
 * face looks to (a box's top from above, its front from the front), so a texture keeps its real size on every part
 * whatever its shape or size.
 * @param object - The object.
 */
export function metricUvs(object: THREE.Object3D) {
  object.traverse((mesh) => {
    // A real model keeps its own texture coordinates.
    if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshStandardMaterial) || !mesh.material.map || mesh.userData.ownUvs) {
      return
    }

    const geometry = mesh.geometry as THREE.BufferGeometry
    const position = geometry.getAttribute("position")
    const normal = geometry.getAttribute("normal")
    const uv = new Float32Array(position.count * 2)
    const { x: sx, y: sy, z: sz } = mesh.scale

    geometry.computeBoundingBox()
    const size = geometry.boundingBox!.getSize(new THREE.Vector3()).multiply(mesh.scale)
    // A texture's streaks (wood grain) run along each face's longer side, as a board's do.
    const along = (first: number, second: number, firstSize: number, secondSize: number) =>
      firstSize >= secondSize ? [first, second] : [second, first]

    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i) * sx, position.getY(i) * sy, position.getZ(i) * sz]
      const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))]
      const [u, v] = nx >= ny && nx >= nz ? along(z, y, size.z, size.y) : ny >= nz ? along(x, z, size.x, size.z) : along(x, y, size.x, size.y)

      uv[i * 2] = u
      uv[i * 2 + 1] = v
    }

    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  })
}

/**
 * Whether a texture is one of the shared ones (a material's texture or the contact shading), which a scene must not
 * free when it is thrown away: the next scene uses it again.
 * @param map - The texture.
 */
export function isShared(map: THREE.Texture | null | undefined) {
  return !!map?.userData.shared
}

/**
 * The soft shading under an object standing on the floor: a dark patch fading out from its footprint, a little wider
 * than it, just above the floor; round under a round object, and lighter under one on legs (the floor shows between
 * them). Marked `shading`, so the masks leave it out.
 * @param width - The object's width, in metres.
 * @param depth - Its depth, in metres.
 * @param round - Whether its footprint is round.
 * @param open - Whether it stands on legs.
 */
export function contactShadow(width: number, depth: number, round = false, open = false) {
  const { reach, darkness, openShare } = BUILDER.scene.contact
  const patch = new THREE.Mesh(
    new THREE.PlaneGeometry(width + reach * 2, depth + reach * 2),
    new THREE.MeshBasicMaterial({
      color: "#000000",
      alphaMap: fade(round ? "round" : "patch"),
      transparent: true,
      opacity: open ? darkness * openShare : darkness,
      depthWrite: false,
    })
  )

  patch.rotation.x = -Math.PI / 2
  // Just above a rug (1 cm), so the shade shows on it too.
  patch.position.y = 0.012
  patch.renderOrder = -1
  patch.userData.shading = true

  return patch
}

/**
 * The soft shading along a corner where two surfaces meet (a wall's foot, the ceiling's edge): a band on one of them,
 * darkest at the corner. Marked `shading`, so the masks leave it out.
 * @param length - The band's length, in metres.
 * @param fromBottom - Whether the corner is at the band's bottom edge (a wall's foot) rather than its top.
 */
export function cornerShading(length: number, fromBottom: boolean) {
  const { band, bandDarkness } = BUILDER.scene.contact
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(length, band),
    new THREE.MeshBasicMaterial({ color: "#000000", alphaMap: fade(fromBottom ? "up" : "down"), transparent: true, opacity: bandDarkness, depthWrite: false })
  )

  strip.userData.shading = true

  return strip
}

/**
 * A shared fade for the shading, white where it is darkest: a patch's soft-edged rectangle or ellipse, or a band fading
 * upwards from its bottom edge or downwards from its top.
 * @param kind - Which fade.
 */
function fade(kind: "patch" | "round" | "up" | "down") {
  return shared(`fade-${kind}`, 1, (context, size) => {
    const image = context.createImageData(size, size)

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const [u, v] = [x / (size - 1), y / (size - 1)]
        // A patch fades over its outer fifth on every side (an ellipse from its rim inwards); a band fades along its
        // height, faster near the corner.
        const edge = kind === "round" ? (1 - Math.hypot(u - 0.5, v - 0.5) * 2) / 0.4 : Math.min(u, 1 - u, v, 1 - v) / 0.2
        const value = kind === "patch" || kind === "round" ? Math.max(0, Math.min(1, edge)) ** 1.5 : (kind === "up" ? v : 1 - v) ** 2.2
        const at = (y * size + x) * 4

        image.data[at] = image.data[at + 1] = image.data[at + 2] = Math.round(value * 255)
        image.data[at + 3] = 255
      }
    }

    context.putImageData(image, 0, 0)
  })
}

/**
 * A material's fine texture, near white with its darker detail (it darkens the color only a little), repeated every
 * `tile` metres.
 * @param kind - Which texture.
 * @param tile - How often it repeats, in metres.
 */
function texture(kind: SurfaceTexture, tile: number) {
  return shared(`${kind}-${tile}`, 1 / tile, (context, size) => paint(context, size, kind))
}

/**
 * A texture painted once on a square canvas and shared from then on.
 * @param key - Which texture.
 * @param repeat - How many times it repeats per metre.
 * @param draw - Paints it.
 */
function shared(key: string, repeat: number, draw: (context: CanvasRenderingContext2D, size: number) => void) {
  const known = painted.get(key)

  if (known) {
    return known
  }

  const canvas = document.createElement("canvas")

  canvas.width = canvas.height = TEXTURE_SIZE
  draw(canvas.getContext("2d")!, TEXTURE_SIZE)
  const made = new THREE.CanvasTexture(canvas)

  made.wrapS = made.wrapT = THREE.RepeatWrapping
  made.repeat.set(repeat, repeat)
  made.anisotropy = 8
  made.colorSpace = key.startsWith("fade") ? THREE.NoColorSpace : THREE.SRGBColorSpace
  made.userData.shared = true
  painted.set(key, made)

  return made
}

/**
 * Paints one of the fine textures in greys near white, the same every time.
 * @param context - The canvas.
 * @param size - Its side, in pixels.
 * @param kind - Which texture.
 */
function paint(context: CanvasRenderingContext2D, size: number, kind: SurfaceTexture) {
  const random = seeded(kind.length * 7919)
  const grey = (value: number) => {
    const level = Math.round(Math.max(0, Math.min(1, value)) * 255)

    return `rgb(${level}, ${level}, ${level})`
  }

  context.fillStyle = grey(kind === "veins" ? 1 : 0.93)
  context.fillRect(0, 0, size, size)

  if (kind === "grain" || kind === "grain-fine") {
    // Long wavy streaks along the board, some darker, and a few lighter ones.
    const lines = kind === "grain" ? 70 : 220

    for (let i = 0; i < lines; i++) {
      const y = random() * size
      const wave = random() * 6
      const phase = random() * Math.PI * 2

      context.strokeStyle = grey(kind === "grain" ? 0.8 + random() * 0.15 : 0.87 + random() * 0.1)
      context.lineWidth = kind === "grain" ? 0.6 + random() * 1.8 : 0.5 + random()
      context.beginPath()

      for (let x = -4; x <= size + 4; x += 4) {
        const at = y + Math.sin((x / size) * Math.PI * 2 + phase) * wave

        if (x === -4) {
          context.moveTo(x, at)
        } else {
          context.lineTo(x, at)
        }
      }

      context.stroke()
    }

    return
  }

  if (kind === "weave" || kind === "rattan") {
    // Threads crossing over and under: alternate light and dark cells, a little uneven.
    const cells = kind === "weave" ? 32 : 12

    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        const over = (x + y) % 2 === 0
        const level = (kind === "weave" ? (over ? 0.97 : 0.86) : over ? 1 : 0.7) + (random() - 0.5) * 0.06
        const step = size / cells

        context.fillStyle = grey(level)
        context.fillRect(x * step, y * step, step, step)
      }
    }

    return
  }

  if (kind === "loops") {
    // Bouclé's small loops: many soft light and dark dots.
    for (let i = 0; i < 900; i++) {
      context.fillStyle = grey(random() < 0.5 ? 0.78 + random() * 0.1 : 1)
      context.beginPath()
      context.arc(random() * size, random() * size, 1.5 + random() * 2.5, 0, Math.PI * 2)
      context.fill()
    }

    return
  }

  if (kind === "veins") {
    // Marble: a few thin wandering veins over a faint cloud.
    for (let i = 0; i < 40; i++) {
      context.fillStyle = `rgba(0, 0, 0, ${0.015 + random() * 0.02})`
      context.beginPath()
      context.arc(random() * size, random() * size, 20 + random() * 50, 0, Math.PI * 2)
      context.fill()
    }

    for (let i = 0; i < 7; i++) {
      let [x, y] = [random() * size, 0]

      context.strokeStyle = grey(0.62 + random() * 0.2)
      context.lineWidth = 0.6 + random() * 1.4
      context.beginPath()
      context.moveTo(x, y)

      while (y < size) {
        x += (random() - 0.5) * 22
        y += 6 + random() * 10
        context.lineTo(x, y)
      }

      context.stroke()
    }

    return
  }

  // A stone's speckle: small chips in lighter and darker greys.
  for (let i = 0; i < 1400; i++) {
    context.fillStyle = grey(0.7 + random() * 0.32)
    context.fillRect(random() * size, random() * size, 1 + random() * 2.5, 1 + random() * 2.5)
  }
}
