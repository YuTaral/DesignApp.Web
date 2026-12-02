import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"

import { BUILDER, type Sheen } from "@/lib/constants"
import type { PlanItem } from "./api"

/** A loaded model: its scene, its size and middle as loaded, and its parts' textures turned grey for recoloring. */
type Loaded = { scene: THREE.Object3D; size: THREE.Vector3; middle: THREE.Vector3; grey: Map<THREE.Texture, THREE.Texture> }

/** The models loaded so far, by path. */
const loaded = new Map<string, Loaded>()

/** The one load of every model, started on first use. */
let loading: Promise<void> | null = null

/**
 * Loads every real model (see `BUILDER.scene.models`) once; later calls get the same load. A model that fails to load
 * is left out (its objects keep their simple model).
 * @returns When all have loaded or failed.
 */
export function loadModels(): Promise<void> {
  if (!loading) {
    const loader = new GLTFLoader()

    loading = Promise.all(
      BUILDER.scene.models.map(async ({ path }) => {
        try {
          const gltf = await loader.loadAsync(path)

          loaded.set(path, prepare(gltf.scene))
        } catch {
          // Left out: the simple model stands in.
        }
      })
    ).then(() => undefined)
  }

  return loading
}

/** Whether the real models have been loaded (or tried), so a view drawn before can be drawn again with them. */
export function modelsLoaded() {
  return loaded.size > 0
}

/**
 * The real model of an object, when one is loaded for its name and shape: a copy stretched to its width, height and
 * depth, standing on the floor around its middle and facing its front, with its body in the object's color (over the
 * texture's detail) and as shiny as its sheen. Null when it has none.
 * @param item - The object.
 */
export function realModel(item: Pick<PlanItem, "label" | "shape" | "width" | "depth" | "height" | "color" | "sheen" | "parts">) {
  const label = item.label.trim().toLowerCase()
  const entry = BUILDER.scene.models.find((m) => m.labels.includes(label) && (m.shape === null || m.shape === item.shape))
  const model = entry && !item.parts ? loaded.get(entry.path) : undefined

  if (!entry || !model) {
    return null
  }

  const [w, d, h] = [item.width / 100, item.depth / 100, Math.max(item.height, 1) / 100]
  const copy = model.scene.clone(true)
  const holder = new THREE.Group()
  const turned = entry.turn % 180 !== 0
  const [across, deep] = turned ? [model.size.z, model.size.x] : [model.size.x, model.size.z]

  copy.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh)) {
      return
    }

    const own = mesh.material as THREE.MeshStandardMaterial
    const body = !entry.body || own.name.includes(entry.body)

    mesh.material = recolored(own, body ? item.color : null, body ? item.sheen : null, model.grey)
    mesh.castShadow = mesh.receiveShadow = true
    // Its own texture coordinates and shared geometry stay as they are (see `metricUvs` and the scene's `dispose`).
    mesh.userData.ownUvs = true
  })

  copy.position.set(-model.middle.x, -model.middle.y + model.size.y / 2, -model.middle.z)
  const turn = new THREE.Group()

  turn.rotation.y = THREE.MathUtils.degToRad(entry.turn)
  turn.add(copy)
  holder.add(turn)
  holder.scale.set(w / across, h / model.size.y, d / deep)

  return holder
}

/**
 * A model as loaded, made ready to copy: its geometry and textures marked shared (never freed with a scene), its size
 * and middle measured, and a grey copy of each of its color textures for recoloring.
 * @param scene - The model's scene.
 */
function prepare(scene: THREE.Object3D): Loaded {
  const box = new THREE.Box3().setFromObject(scene)
  const grey = new Map<THREE.Texture, THREE.Texture>()

  scene.traverse((mesh) => {
    if (!(mesh instanceof THREE.Mesh)) {
      return
    }

    const look = mesh.material as THREE.MeshStandardMaterial

    mesh.geometry.userData.shared = true

    for (const map of [look.map, look.normalMap, look.roughnessMap, look.metalnessMap, look.aoMap]) {
      if (map) {
        map.userData.shared = true
      }
    }

    if (look.map && !grey.has(look.map)) {
      grey.set(look.map, greyed(look.map))
    }
  })

  return { scene, size: box.getSize(new THREE.Vector3()), middle: box.getCenter(new THREE.Vector3()), grey }
}

/**
 * A part's material for one object: a copy of the model's, and for the body, the object's color over the grey of its
 * texture (so the color reads true and the texture's detail stays), as rough as its sheen when it has one.
 * @param own - The model's material.
 * @param color - The object's color for the body; null for a part that keeps its own look.
 * @param sheen - The object's sheen, for the body.
 * @param grey - The model's grey textures.
 */
function recolored(own: THREE.MeshStandardMaterial, color: string | null, sheen: Sheen | null | undefined, grey: Map<THREE.Texture, THREE.Texture>) {
  const copy = own.clone()

  if (color === null) {
    return copy
  }

  copy.color = new THREE.Color(color)
  copy.map = own.map ? (grey.get(own.map) ?? own.map) : null

  if (sheen) {
    copy.roughness = BUILDER.scene.sheen[sheen]
    copy.roughnessMap = null
  }

  return copy
}

/**
 * A grey copy of a color texture, as bright on average as `BUILDER.scene.modelBrightness`, so a color laid over it keeps
 * its hue and lightness and the texture only adds detail (weave, grain).
 * @param map - The texture.
 */
function greyed(map: THREE.Texture) {
  const image = map.image as CanvasImageSource & { width: number; height: number }
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d", { willReadFrequently: true })!

  canvas.width = image.width
  canvas.height = image.height
  context.drawImage(image, 0, 0)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  const data = pixels.data
  // Light adds up in linear terms: each pixel's luminance in linear light, averaged, then scaled and turned back to sRGB.
  const linear = (value: number) => (value / 255) ** 2.2
  const luminance = (i: number) => 0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2])
  let total = 0

  for (let i = 0; i < data.length; i += 4) {
    total += luminance(i)
  }

  const gain = BUILDER.scene.modelBrightness / Math.max(1e-4, total / (data.length / 4))

  for (let i = 0; i < data.length; i += 4) {
    const level = Math.round(Math.min(1, luminance(i) * gain) ** (1 / 2.2) * 255)

    data[i] = data[i + 1] = data[i + 2] = level
  }

  context.putImageData(pixels, 0, 0)
  const made = new THREE.CanvasTexture(canvas)

  made.colorSpace = THREE.SRGBColorSpace
  made.flipY = map.flipY
  made.wrapS = map.wrapS
  made.wrapT = map.wrapT
  made.userData.shared = true

  return made
}
