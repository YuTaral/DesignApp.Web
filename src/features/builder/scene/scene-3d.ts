import * as THREE from "three"
import { dressSurface, LAMP_SHADE } from "../models/decor-3d"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

import {
  OBJECT_STYLE,
  VIEW_CORNER,
  BACKSPLASH,
  BUILDER,
  PRODUCTS,
  CASING,
  CABINET_FRONTS,
  HANDLE_STYLE,
  HARDWARE,
  CEILING_STYLE,
  COVERING_KIND,
  CURTAIN_LENGTH,
  CURTAIN_STYLE,
  ITEM_FORM,
  ITEM_SHAPE,
  STYLE_DETAILS,
  MOULDING,
  PANORAMA,
  PLAN_SIDE,
  TIME_OF_DAY,
  WAINSCOT,
  WALL_FINISH,
  ZONE,
  type FloorType,
  type ItemShape,
  type TilePattern,
  type WallFinish,
} from "@/lib/constants"
import type { ItemBox, OutlinePoint, Plan, PlanItem, PlanShot, RoomFittings, WindowCovering, Worktop } from "../types"
import { cabinetFront, type CabinetModelFittings } from "../models/cabinet-3d"
import { bathroomFloorPreset, bathroomWallPreset } from "../models/bathroom-models"
import { diningFloorPreset } from "../models/dining-models"
import { officeFloorPreset, officeWallPreset } from "../models/office-models"
import { kidsFloorPreset, kidsWallPreset } from "../models/kids-models"
import { hallwayFloorPreset, hallwayWallPreset } from "../models/hallway-models"
import { laundryFloorPreset, laundryWallPreset } from "../models/laundry-models"
import { closetFloorPreset } from "../models/closet-models"
import { curtainHeading, isCurtains } from "../room/covering"
import { isCabinet } from "../room/fittings"
import { catalogDesign } from "../catalog/catalog-designs"
import { ceilingDesign, shadePreset } from "../models/living-room-light-models"
import { livingFloorPreset } from "../models/living-room-models"
import { kitchenAppliance, kitchenHood } from "../models/kitchen-appliance-models"
import { kitchenRun } from "../models/kitchen-3d"
import { kitchenFittings, kitchenFurniture, kitchenIsland } from "../models/kitchen-furniture-models"
import { kitchenWallDetail } from "../models/kitchen-wall-models"
import { livingWallPreset, openingPreset } from "../models/living-room-wall-models"
import { coffeeTablePreset, mediaStandPreset } from "../models/product-models"
import { bedroomFloorPreset, bedroomWallPanel } from "../models/bedroom-models"
import { isCeilingLight, isLightOn, spotGrid, trackHeads } from "../room/lights"
import { onProductImageLoaded, prepareProductTextures, productTexture } from "./product-texture"
import { bevelledBox, blockAdder, material } from "../models/blocks-3d"
import { pieceKit, type PieceBuilder, type PieceItem, type PieceOptions } from "../models/piece-kit"
import { bedPiece, chairPiece, sofaPiece } from "../models/piece-seats"
import { boxPiece, cylinderPiece, lampPiece, plantPiece, roundedPiece, rugPiece, tablePiece } from "../models/piece-forms"
import { contactShadow, cornerShading, isShared, metricUvs, printTexture, surface, toRelief } from "./look-3d"
import { CUBE_FACES, type Vec3 } from "./panorama"
import type { PanoramaCapture, PanoramaJob } from "./panorama.worker"
import { hasParts, isMountedShape, isWallItem, legSide, partsOf } from "../room/builder-store"
import { cameraStand, fromWall, seenFrom, wallLength, wallOf, wallPoint, walls, type OutlineWall } from "../room/room-outline"
import { FLOOR_TILE_METRES, paintBacksplash, paintFloor, shade } from "./floor-texture"
import type { Frame } from "../hooks/use-view-zoom"
import { archRadius, casingFor, trimBands, trimRuns } from "../room/trim"
import { behindUnit, OPEN_BEHIND, ownSplashColor, splashHeight, SPLASH_TILE_METRES, type Behind } from "../room/worktop"
import { paintWall, WALL_TILE_METRES, wallSurface } from "./wall-texture"
import { isEllipticalTop } from "../room/table-top"
import { cornerProjection, middleProjection } from "./room-camera"
import { backsplashAspect, backsplashTilePattern, floorTilePattern, wallTilePattern } from "../room/tile-pattern"

/**
 * Draws a built room in 3D: the floor in its material and color, the walls and the ceiling, the windows and doors in
 * them and what hangs on them, and each object as a simple model of its shape, size and color. The camera stands across the room from the
 * wall the plan looks at (`plan.view`, see `cameraStand`), at a photographer's height and held level. The same picture is the
 * guide the image model turns into a photo, so what the user sees is what it gets.
 */
export class PlanScene {
  private readonly renderer: THREE.WebGLRenderer
  private camera: THREE.PerspectiveCamera | null = null
  private orbit: { plan: Plan; scene: THREE.Scene; walls: CutawayWalls; detail: THREE.DirectionalLight; camera: THREE.PerspectiveCamera; width: number; height: number } | null = null
  // The floor drawn in Orbit: its rooms, kept so moving the camera only draws them again.
  private floorOrbit: (FloorScene & { rooms: PlacedRoom[]; camera: THREE.PerspectiveCamera; width: number; height: number }) | null = null
  // The last room drawn, kept so a zoom only draws it again (building it is the slow part).
  private last: { plan: Plan; scene: THREE.Scene; width: number; height: number; tilt: number; ratio: number; crop: Frame; sketch: boolean; interactive: boolean; detail: THREE.DirectionalLight | null } | null = null
  // Stops listening for uploaded products' images, which draw the last room again once they have loaded.
  private readonly stopImages: () => void
  // The soft studio light around the room, made once (see `studio`).
  private environment: THREE.WebGLRenderTarget | null = null

  /**
   * @param canvas - The canvas to draw on.
   * @param transparent - Allows the viewer background to show outside the orbit model.
   * @throws Error when the browser has no WebGL.
   */
  constructor(canvas: HTMLCanvasElement, transparent = false) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent, preserveDrawingBuffer: true })
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    // Bright light rolls off softly instead of clipping, keeping colors as they are below it.
    this.renderer.toneMapping = THREE.NeutralToneMapping
    // The whole picture a little darker, so the photo made from it is as bright as a real room's.
    this.renderer.toneMappingExposure = BUILDER.scene.exposure
    this.stopImages = onProductImageLoaded(() => {
      const last = this.last
      const orbit = this.orbit
      const floor = this.floorOrbit

      if (orbit) {
        this.renderOrbit(orbit.plan, orbit.camera, orbit.width, orbit.height, true)
      } else if (floor) {
        this.renderFloorOrbit(floor.rooms, floor.camera, floor.width, floor.height, true)
      } else if (last) {
        this.render(last.plan, last.width, last.height, last.ratio, last.tilt, last.crop, last.sketch, last.interactive)
      }
    })
  }

  /** The soft studio light around the room, which shiny things reflect: made on first use and kept. */
  private studio() {
    if (!this.environment) {
      const generator = new THREE.PMREMGenerator(this.renderer)
      const studio = new RoomEnvironment()

      this.environment = generator.fromScene(studio, 0.04)
      studio.dispose()
      generator.dispose()
    }

    return this.environment.texture
  }

  /**
   * Draws the room at a size in CSS pixels.
   * @param plan - The room.
   * @param width - The width to draw, in CSS px.
   * @param height - The height to draw, in CSS px.
   * @param ratio - Device pixels per CSS pixel.
   * @param tilt - How far to tilt the photo's camera up, in degrees (the Ceiling tab looks up at it); 0 for the photo's view.
   * @param crop - The part of the picture shown, as shares of it (the 3D view zoomed in); the whole picture when missing.
   * @param sketch - Whether to draw it as a flat layout sketch (see `flatten`), for a Realistic photo's guide.
   * @param interactive - Adds presentation lighting for the room viewer.
   */
  render(plan: Plan, width: number, height: number, ratio = window.devicePixelRatio || 1, tilt = 0, crop: Frame = WHOLE_PICTURE, sketch = false, interactive = false) {
    const previous = this.last

    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    const scene = buildScene(plan, this.renderer.capabilities.getMaxAnisotropy(), false, this.studio())

    const detail = interactive && !sketch ? roomDetailLight(scene, plan) : null

    if (sketch) {
      flatten(scene, plan.floorColor, true)
    }

    this.last = { plan, scene, width, height, tilt, ratio, crop, sketch, interactive, detail }
    this.reframe(crop)

    // The room drawn before is freed only now: its materials keep their shaders compiled until the new room has used
    // them, so drawing view after view doesn't compile them all again (slow in Firefox).
    if (previous) {
      dispose(previous.scene)
    }
  }

  /**
   * Draws the last room again showing another part of the picture, without building it again (the 3D view's zoom).
   * @param crop - The part of the picture shown, as shares of it.
   */
  reframe(crop: Frame) {
    if (!this.last) {
      return
    }

    const { plan, scene, width, height, tilt, detail } = this.last

    this.camera = camera(plan, width, height, crop, tilt === 0)
    this.camera.rotateX(THREE.MathUtils.degToRad(tilt))
    aimRoomDetail(detail, this.camera)
    this.renderer.render(scene, this.camera)
  }

  /**
   * Draws the interactive room with an independent orbit camera, retaining its scene between camera movements.
   * @param plan - The current room.
   * @param view - The orbit camera.
   * @param width - CSS width of its canvas.
   * @param height - CSS height of its canvas.
   * @param refresh - Rebuilds the scene when a product image finishes loading.
   */
  renderOrbit(plan: Plan, view: THREE.PerspectiveCamera, width: number, height: number, refresh = false) {
    const previous = this.orbit
    const current = !refresh && previous?.plan === plan ? previous : null
    const cutaway: CutawayWalls = current?.walls ?? new Map()
    const scene = current?.scene ?? buildScene(plan, this.renderer.capabilities.getMaxAnisotropy(), true, this.studio(), cutaway)
    const detail = current?.detail ?? roomDetailLight(scene, plan)
    let redrawShadows = !current

    if (previous?.width !== width || previous?.height !== height) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, BUILDER.orbit.maxPixelRatio))
      this.renderer.setSize(width, height, false)
    }

    for (const [wall, group] of cutaway) {
      // A wall seen from outside is the one between the viewer and the room.
      const inside = (view.position.x - wall.start.x / 100) * wall.nx + (view.position.z - wall.start.y / 100) * wall.ny
      const visible = inside >= 0

      redrawShadows ||= group.visible !== visible
      group.visible = visible
    }

    this.orbit = { plan, scene, walls: cutaway, detail, camera: view, width, height }
    aimRoomDetail(detail, view)
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.shadowMap.needsUpdate ||= redrawShadows
    this.renderer.render(scene, view)

    if (!current && previous) {
      dispose(previous.scene)
    }
  }

  /**
   * Draws a floor's rooms together with an independent orbit camera, as `renderOrbit` does one room: each room's walls
   * between the camera and its inside are left out.
   * @param rooms - The rooms where they stand on the floor.
   * @param view - The orbit camera.
   * @param width - CSS width of its canvas.
   * @param height - CSS height of its canvas.
   * @param refresh - Rebuilds the scene when a product image finishes loading.
   */
  renderFloorOrbit(rooms: PlacedRoom[], view: THREE.PerspectiveCamera, width: number, height: number, refresh = false) {
    const previous = this.floorOrbit
    const current = !refresh && previous && samePlaces(previous.rooms, rooms) ? previous : null
    const built = current ?? floorScene(rooms, this.renderer.capabilities.getMaxAnisotropy(), this.studio())
    const local = new THREE.Vector3()
    let redrawShadows = !current

    if (previous?.width !== width || previous?.height !== height) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, BUILDER.orbit.maxPixelRatio))
      this.renderer.setSize(width, height, false)
    }

    for (const { group, walls: cutaway } of built.parts) {
      // The camera in the room's own metres, where its walls are.
      group.worldToLocal(local.copy(view.position))

      for (const [wall, part] of cutaway) {
        const visible = (local.x - wall.start.x / 100) * wall.nx + (local.z - wall.start.y / 100) * wall.ny >= 0

        redrawShadows ||= part.visible !== visible
        part.visible = visible
      }
    }

    this.floorOrbit = { ...built, rooms, camera: view, width, height }
    aimRoomDetail(built.detail, view)
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.shadowMap.needsUpdate ||= redrawShadows
    this.renderer.render(built.scene, view)

    if (!current && previous) {
      dispose(previous.scene)
    }
  }

  /** Frees the last room drawn. */
  private forget() {
    if (this.last) {
      dispose(this.last.scene)
      this.last = null
    }
  }

  /**
   * Draws the room, every wall included, from one point in the six directions of a cube camera.
   * @param plan - The room.
   * @param at - Where the camera stands, in the scene's metres.
   * @param size - Each face's width and height, in pixels.
   * @param sketch - Whether to draw it as a flat layout sketch (see `flatten`), for a Realistic photo's guide.
   * @returns Each face's pixels (RGBA, row by row from the top), in `CUBE_FACES` order; the page gets a frame between
   *   faces, so it keeps responding.
   */
  async renderFaces(plan: Plan, at: THREE.Vector3, size: number, sketch = false): Promise<Uint8ClampedArray[]> {
    const copy = document.createElement("canvas")
    const context = copy.getContext("2d", { willReadFrequently: true })
    const scene = buildScene(plan, this.renderer.capabilities.getMaxAnisotropy(), true, this.studio())
    const faces: Uint8ClampedArray[] = []

    if (!context) {
      throw new Error("No 2D canvas")
    }

    if (sketch) {
      flatten(scene, plan.floorColor)
    }

    this.renderer.setPixelRatio(1)
    this.renderer.setSize(size, size, false)
    copy.width = size
    copy.height = size

    for (const { forward, up } of CUBE_FACES) {
      this.renderer.render(scene, cubeCamera(at, forward, up))
      context.drawImage(this.renderer.domElement, 0, 0)
      faces.push(context.getImageData(0, 0, size, size).data)
      await nextFrame()
    }

    dispose(scene)

    return faces
  }

  /**
   * The wall at a point of the last picture drawn, if a wall in view is there (not the one behind the camera).
   * @param plan - The room drawn.
   * @param x - Across the picture, -1 (left) to 1 (right).
   * @param y - Up the picture, -1 (bottom) to 1 (top).
   */
  wallAt(plan: Plan, x: number, y: number): number | null {
    if (!this.camera) {
      return null
    }

    const raycaster = new THREE.Raycaster()
    const behind = cameraStand(plan).behind
    const meshes = walls(plan)
      .filter((wall) => wall.index !== behind)
      .map((wall) => wallMesh(plan, wall, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))

    raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera)

    // The walls aren't in a scene, so their placement is applied by hand before the ray is cast.
    for (const mesh of meshes) {
      mesh.updateMatrixWorld()
    }

    const hit = raycaster.intersectObjects(meshes)[0]

    for (const mesh of meshes) {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }

    return (hit?.object.userData.wall as number | undefined) ?? null
  }

  /**
   * Frees the GPU resources.
   * @param release - Whether to free the WebGL context at once too (browsers allow only a few at a time); only for a
   *   canvas that is thrown away, as its context can't be used again. "detached" waits until React removes the canvas.
   */
  dispose(release: boolean | "detached" = false) {
    this.stopImages()
    this.forget()

    if (this.orbit) {
      dispose(this.orbit.scene)
      this.orbit = null
    }

    if (this.floorOrbit) {
      dispose(this.floorOrbit.scene)
      this.floorOrbit = null
    }

    this.environment?.dispose()
    this.environment = null
    this.renderer.dispose()

    if (release === "detached") {
      queueMicrotask(() => {
        if (!this.renderer.domElement.isConnected) {
          this.renderer.forceContextLoss()
        }
      })
    } else if (release) {
      this.renderer.forceContextLoss()
    }
  }
}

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
 * The room's 3D view at the guide's size, as a PNG for the image model.
 * @param plan - The room.
 * @param sketch - Whether to draw it as a flat layout sketch (see `flatten`), for a Realistic photo.
 * @param direct - Whether to capture at export resolution with the interactive view’s lighting.
 * @returns The PNG.
 * @throws Error when WebGL is missing or the picture can't be made.
 */
export async function renderGuide(plan: Plan, sketch = false, direct = false): Promise<Blob> {
  if (direct) {
    await prepareProductTextures(plan.items)
  }

  const { width, height } = direct ? BUILDER.render : BUILDER.guide
  const canvas = document.createElement("canvas")
  const view = new PlanScene(canvas)

  try {
    view.render(plan, width, height, 1, 0, WHOLE_PICTURE, sketch, direct)

    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/png"))
  } finally {
    view.dispose(true)
  }
}

/**
 * The room's 360° view from one spot, for the image model: an equirectangular PNG (its middle facing the back wall, its
 * ends meeting behind), with each object's box in it. It is drawn as the six faces of a cube camera at eye height,
 * every wall included, joined into one picture; the boxes come from the same faces drawn in flat object colors, and the
 * object masks (by which the API brings the photo's colors back to the room as planned, as for a photo) from them drawn
 * with a picture's art, screen or mirror left out. The joining runs in a worker, so the page keeps responding.
 * @param plan - The room.
 * @param spot - Where the camera stands, in cm on the plan.
 * @param sketch - Whether to draw it as a flat layout sketch (see `flatten`), for a Realistic photo.
 * @param includeLayout - Whether to make masks and object boxes for the AI photo path.
 * @returns The image and, when requested, its masks and layout.
 * @throws Error when WebGL is missing or the picture can't be made.
 */
export async function renderPanorama(plan: Plan, spot: OutlinePoint, sketch = false, includeLayout = true): Promise<PanoramaCapture> {
  if (!includeLayout) {
    await prepareProductTextures(plan.items)
  }

  const { width, height, faceSize } = PANORAMA
  const at = new THREE.Vector3(spot.x / 100, eyeHeight(plan), spot.y / 100)
  const canvas = document.createElement("canvas")
  const view = new PlanScene(canvas)
  const ids: Uint8Array[] = []
  const masks: Uint8Array[] = []
  let colors: Uint8ClampedArray[]

  try {
    colors = await view.renderFaces(plan, at, faceSize, sketch)
  } finally {
    view.dispose(true)
  }

  if (includeLayout) {
    // One face at a time, with a frame between, so the page keeps responding.
    for (const { forward, up } of CUBE_FACES) {
      ids.push(...drawIds(plan, [cubeCamera(at, forward, up)], faceSize, faceSize, true))
      masks.push(...drawIds(plan, [cubeCamera(at, forward, up)], faceSize, faceSize, true, true))
      await nextFrame()
    }
  }

  const layout = includeLayout ? { ids, masks, items: plan.items.length, minPixels: PANORAMA.minBoxPixels } : undefined
  const job: PanoramaJob = { colors, size: faceSize, width, height, layout }
  // Started only once the faces are drawn, so a failed drawing leaves no worker behind.
  const worker = new Worker(new URL("./panorama.worker.ts", import.meta.url), { type: "module" })

  try {
    return await new Promise<PanoramaCapture>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<PanoramaCapture | { error: string }>) => {
        if ("error" in event.data) {
          reject(new Error(event.data.error))

          return
        }

        resolve(event.data)
      }
      worker.onerror = (event) => reject(new Error(event.message))
      worker.postMessage(job, [...colors.map((face) => face.buffer), ...ids.map((face) => face.buffer), ...masks.map((face) => face.buffer)])
    })
  } finally {
    worker.terminate()
  }
}

/**
 * Whether an object stands within `BUILDER.scene.cameraClearance` of the camera (the camera would be inside or against
 * it), like the API's PlanPrompt.AtCamera.
 * @param item - The object standing on the floor.
 * @param camera - Where the camera stands, in cm on the plan.
 */
function atCamera(item: PlanItem, camera: { x: number; y: number }) {
  const turn = (item.rotation * Math.PI) / 180
  const [dx, dy] = [camera.x - item.x, camera.y - item.y]
  const along = Math.max(Math.abs(dx * Math.cos(turn) + dy * Math.sin(turn)) - item.width / 2, 0)
  const across = Math.max(Math.abs(-dx * Math.sin(turn) + dy * Math.cos(turn)) - item.depth / 2, 0)

  return Math.hypot(along, across) < BUILDER.scene.cameraClearance
}

/**
 * Turns a built room into a flat layout sketch: every surface in its own color and pattern, unlit, with no shadows and
 * no shading strips. A Realistic photo's guide is drawn so: the image model copied a lit 3D view's rendered look, but
 * took a sketch for the layout alone and painted real materials and light (December 2026 test). The floor is its plain
 * planned color, without its pattern: seen from the side, its planks' joints read as a grid and the photos made tiles
 * of them; the prompt names the floor, and a run's later views copy it from the first. Selected construction presets
 * retain diffuse face shading so adjacent cushions, hardware and shelves stay separate in the sketch.
 * @param scene - The room, built by `buildScene`; its materials are swapped, and the old ones freed (not their textures,
 *   which the new ones keep).
 * @param floorColor - The floor's planned color (its pattern carried it).
 * @param separateProductReferences - Whether the photo request supplies uploaded product crops separately.
 */
function flatten(scene: THREE.Scene, floorColor: string, separateProductReferences = false) {
  const sketchMaterial = (material: THREE.Material, showConstruction: boolean, productPhoto: boolean) => {
    const { color, map } = material as THREE.MeshStandardMaterial
    const options = {
      color: productPhoto ? new THREE.Color(material.userData.guideColor as string) : (color?.clone() ?? new THREE.Color(BUILDER.scene.sketchBlank)),
      // The uploaded crop goes to the model as a separate appearance reference. Here it supplies only the silhouette.
      map: productPhoto ? null : map ?? null,
      alphaMap: productPhoto ? map?.userData.cutoutMask ?? null : null,
      alphaTest: productPhoto ? PRODUCTS.cutout.alphaTest : material.alphaTest,
      vertexColors: material.vertexColors,
      side: material.side,
      transparent: material.transparent,
      opacity: material.opacity,
      depthWrite: material.depthWrite,
    }
    const sketch = showConstruction
      ? new THREE.MeshLambertMaterial({ ...options, emissive: options.color, emissiveIntensity: material.vertexColors ? 0 : 0.13 })
      : new THREE.MeshBasicMaterial(options)

    material.dispose()

    return sketch
  }

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return
    }

    if (object.userData.shading) {
      object.visible = false

      return
    }

    const swap = (material: THREE.Material) => sketchMaterial(material, object.userData.showConstruction === true, separateProductReferences && object.userData.productPhoto === true)

    object.material = Array.isArray(object.material) ? object.material.map(swap) : swap(object.material)

    if (object.userData.surface === MASK_ID.floor) {
      Object.assign(object.material as THREE.MeshBasicMaterial, { map: null, color: new THREE.Color(floorColor) })
    }

    object.castShadow = false
    object.receiveShadow = false
  })
}

/** Waits for the browser's next frame, so a long drawing lets the page respond between its parts. */
function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
}

/**
 * A square 90° camera looking one way, for one face of a cube camera.
 * @param at - Where it stands.
 * @param forward - Where it looks.
 * @param up - Which way is up in its picture.
 */
function cubeCamera(at: THREE.Vector3, forward: Vec3, up: Vec3) {
  const face = new THREE.PerspectiveCamera(90, 1, 0.05, 100)

  face.position.copy(at)
  face.up.set(...up)
  face.lookAt(at.x + forward[0], at.y + forward[1], at.z + forward[2])

  return face
}

/**
 * A photographer's eye height in the room, in metres: below its ceiling.
 * @param plan - The room.
 */
function eyeHeight(plan: Pick<Plan, "height">) {
  return Math.min(BUILDER.scene.eyeHeight, plan.height - 0.3)
}

/** The whole picture, as shares of it. */
const WHOLE_PICTURE: Frame = { x: 0, y: 0, width: 1, height: 1 }

/**
 * The camera: across the room from the middle of the wall in view, just inside the room (`cameraStand`), at a
 * photographer's height, held level and looking straight at the wall in view. Its lens shows the room's whole width from halfway to the far wall
 * (within an interior photographer's widest range), so the side walls and what stands by them are in the picture, and
 * it is shifted down to show more floor than ceiling. The level middle view backs up through an outer wall opening
 * with a narrower lens to reduce foreground magnification. From a near corner it is turned to look diagonally across the
 * room with a narrower lens through the rear opening where it fits. From the plan's camera spot it looks towards the wall's middle, its lens fitted
 * from where it stands. The API's PlanCamera uses the same lens.
 * @param plan - The room.
 * @param width - The picture's width.
 * @param height - The picture's height.
 * @param crop - The part of the picture shown, as shares of it (zoomed in); the whole picture when missing.
 * @param level - Whether this is the level view, which can use the opening behind the camera.
 */
export function camera(plan: Plan, width: number, height: number, crop: Frame = WHOLE_PICTURE, level = true) {
  const eye = eyeHeight(plan)
  const stand = cameraStand(plan)
  const [across, away] = [stand.across / 100, stand.stand / 100]
  const [x, z] = [stand.x / 100, stand.y / 100]

  // The horizontal view that fits the far wall, kept in a wide lens's range, then the vertical view of the taller,
  // shifted frame the picture is cut from.
  // The whole width shows from part of the way to the far wall, so the side walls are in the picture.
  const fit = THREE.MathUtils.radToDeg(2 * Math.atan((across / 2) / Math.max(BUILDER.scene.minFitDistance / 100, away * BUILDER.scene.fitDepthShare)))
  const fov = stand.fov ?? Math.min(BUILDER.scene.maxFov, Math.max(BUILDER.scene.minFov, fit))
  const slope = Math.tan(THREE.MathUtils.degToRad(fov) / 2)
  const fullHeight = height * (1 + BUILDER.scene.lensShift)
  const framing = {
    stand: away, slope, aspect: width / height,
    opening: { distance: stand.deep / 100, halfWidth: level ? stand.openingHalfWidth / 100 : 0, below: eye, above: plan.height - eye },
  }
  const corner = stand.corner === VIEW_CORNER.Left || stand.corner === VIEW_CORNER.Right
  const projection = corner ? cornerProjection(framing, stand.turn) : { ...middleProjection(framing), turn: stand.turn }
  const pullback = projection.stand - away
  const [normalX, normalZ] = [stand.normalX, stand.normalY]
  const [eyeX, eyeZ] = [x + normalX * pullback, z + normalZ * pullback]
  const [cos, sin] = [Math.cos(projection.turn), Math.sin(projection.turn)]
  const vertical = 2 * Math.atan(projection.slope * (fullHeight / width))
  const view = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(vertical), width / fullHeight, 0.05, 100)

  // The picture is the bottom of the taller frame (the lens shifted down), and a zoom shows part of the picture.
  view.setViewOffset(width, fullHeight, crop.x * width, fullHeight - height + crop.y * height, crop.width * width, crop.height * height)
  view.position.set(eyeX, eye, eyeZ)
  view.lookAt(eyeX - normalX * cos + normalZ * sin, eye, eyeZ - normalZ * cos - normalX * sin)

  return view
}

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
function ceilingFixture(plan: Plan, item: PlanItem, on: boolean) {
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
function roomDetailLight(scene: THREE.Scene, plan: Plan) {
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
function detailKey(scene: THREE.Scene, plan: Plan) {
  const settings = BUILDER.scene.roomDetail
  const daylight = BUILDER.scene.moods[plan.finish.timeOfDay].sky / BUILDER.scene.moods.Midday.sky
  const key = new THREE.DirectionalLight(BUILDER.scene.sky, settings.key * daylight)

  scene.environmentIntensity += settings.reflection * daylight
  scene.add(key)
  showPrints(scene)

  return key
}

/** A room placed on a floor: its plan, where its own corner (0, 0) stands in metres, and its clockwise turn in degrees. */
export type PlacedRoom = { plan: Plan; x: number; z: number; turn: number }

/** A floor's rooms drawn together: each room's part of the scene with its walls, and the viewer's key light. */
type FloorScene = { scene: THREE.Scene; parts: { group: THREE.Group; walls: CutawayWalls }[]; detail: THREE.DirectionalLight }

/**
 * Whether two lists put the same rooms in the same places.
 * @param a - One list.
 * @param b - The other.
 */
function samePlaces(a: PlacedRoom[], b: PlacedRoom[]) {
  return a.length === b.length && a.every((room, i) => room.plan === b[i].plan && room.x === b[i].x && room.z === b[i].z && room.turn === b[i].turn)
}

/**
 * The box a floor's rooms fill, in metres.
 * @param rooms - The rooms where they stand.
 */
export function placedBounds(rooms: PlacedRoom[]) {
  const box = new THREE.Box3()
  const up = new THREE.Vector3(0, 1, 0)

  for (const { plan, x, z, turn } of rooms) {
    const angle = THREE.MathUtils.degToRad(-turn)

    for (const [across, along] of [[0, 0], [plan.width, 0], [0, plan.length], [plan.width, plan.length]]) {
      box.expandByPoint(new THREE.Vector3(across, plan.height, along).applyAxisAngle(up, angle).add(new THREE.Vector3(x, 0, z)))
    }

    box.expandByPoint(new THREE.Vector3(x, 0, z))
  }

  return box
}

/**
 * A floor's rooms as one cutaway scene. Each room is drawn as in Orbit and set in its place; they share the first
 * room's daylight, its sun's shadow spread over them all, and each keeps its own lamps.
 * @param rooms - The rooms where they stand, at least one.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 * @param environment - The soft studio light around the rooms.
 */
function floorScene(rooms: PlacedRoom[], anisotropy: number, environment: THREE.Texture): FloorScene {
  const scene = new THREE.Scene()
  const box = placedBounds(rooms)
  const middle = box.getCenter(new THREE.Vector3())
  const parts = rooms.map(({ plan, x, z, turn }, index) => {
    const walls: CutawayWalls = new Map()
    const room = buildScene(plan, anisotropy, true, environment, walls)
    const group = new THREE.Group()
    const sunTargets = new Set(room.children.flatMap((child) => (child instanceof THREE.DirectionalLight ? [child.target] : [])))

    group.position.set(x, 0, z)
    group.rotation.y = THREE.MathUtils.degToRad(-turn)

    for (const child of [...room.children]) {
      const daylight = child instanceof THREE.HemisphereLight || child instanceof THREE.AmbientLight || child instanceof THREE.DirectionalLight || sunTargets.has(child)

      if (!daylight) {
        group.add(child)
      } else if (index === 0) {
        scene.add(child)
      }
    }

    if (index === 0) {
      scene.environment = room.environment
      scene.environmentIntensity = room.environmentIntensity
    }

    dispose(room)
    scene.add(group)

    return { group, walls }
  })

  for (const light of scene.children) {
    if (light instanceof THREE.HemisphereLight) {
      light.intensity *= BUILDER.scene.roomDetail.sky
    } else if (light instanceof THREE.DirectionalLight && light.castShadow) {
      // The sun keeps its direction, shining on the middle of the floor.
      light.position.sub(light.target.position).add(middle)
      light.target.position.copy(middle)
      fitRoomShadow(light, box)
    }
  }

  scene.updateMatrixWorld()

  return { scene, parts, detail: detailKey(scene, rooms[0].plan) }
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
function showPrints(root: THREE.Object3D) {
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
function fitRoomShadow(light: THREE.DirectionalLight, room: THREE.Box3) {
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
function aimRoomDetail(light: THREE.DirectionalLight | null, view: THREE.Camera) {
  light?.position.set(...BUILDER.scene.roomDetail.offset).applyQuaternion(view.quaternion)
}

/** The visible shell and attachments for each wall in the Orbit view. */
type CutawayWalls = Map<OutlineWall, THREE.Group>

/**
 * The room as a three.js scene, in metres: x across (0 at the left wall), y up, z towards the front (0 at the back
 * wall).
 * @param plan - The room.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 * @param allWalls - Whether to draw the wall behind the camera too (for a 360° view, which has no behind).
 * @param environment - The soft studio light around the room, which shiny things reflect; none for the masks.
 * @param cutaway - When supplied, groups every wall with its own attachments and leaves the roof open.
 */
function buildScene(plan: Plan, anisotropy: number, allWalls = false, environment: THREE.Texture | null = null, cutaway?: CutawayWalls) {
  const { width, length, height, finish } = plan
  const mood = BUILDER.scene.moods[finish.timeOfDay]
  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight(mood.sun, mood.sunPower)
  // How many lights already light the room (see `switchOn`).
  let lit = 0
  const reach = Math.max(width, length) * 1.2
  // The floor and ceiling are the outline's shape; turned flat, the shape's y runs along the room (the floor's is
  // flipped, as it turns the other way).
  const shape = (flip: number) => new THREE.ShapeGeometry(new THREE.Shape(plan.outline.map((p) => new THREE.Vector2(p.x / 100, (flip * p.y) / 100))))
  const floor = new THREE.Mesh(shape(-1), floorMaterial(plan, anisotropy))
  // The ceiling gets no direct light, so it glows a little to read as the color it is.
  const ceiling = new THREE.Mesh(
    shape(1),
    new THREE.MeshStandardMaterial({ color: finish.ceilingColor, emissive: finish.ceilingColor, emissiveIntensity: 0.55, roughness: 0.9 })
  )
  // Every wall but the one behind the camera is drawn, with the windows and doors on them.
  const stand = allWalls ? null : cameraStand(plan)
  const behind = stand?.behind ?? -1
  const wallGroups = new Map<number, THREE.Group>()
  const addToWall = (index: number, ...parts: THREE.Object3D[]) => (wallGroups.get(index) ?? scene).add(...parts)

  scene.background = new THREE.Color(BUILDER.scene.background)
  scene.environment = environment
  // The studio light dims with the sky: an evening room stays dark.
  scene.environmentIntensity = BUILDER.scene.environment * (mood.sky / BUILDER.scene.moods.Midday.sky)
  scene.add(new THREE.HemisphereLight(BUILDER.scene.sky, BUILDER.scene.ground, mood.sky), new THREE.AmbientLight(BUILDER.scene.sky, mood.ambient))
  sun.position.copy(sunAt(plan))
  sun.target.position.set(width / 2, 0, length / 2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  // Soft shadow edges; and flat faces free of shadow speckle without lifting shadows off what casts them.
  sun.shadow.radius = 4
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.02
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 4 })
  scene.add(sun, sun.target)

  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  floor.userData.surface = MASK_ID.floor
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.set(0, height, 0)
  ceiling.userData.surface = MASK_ID.ceiling
  scene.add(floor)

  if (cutaway) {
    dispose(ceiling)
    scene.background = null
  } else {
    scene.add(ceiling, ceilingDetails(plan))
  }

  for (const wall of walls(plan).filter((w) => w.index !== behind)) {
    const mesh = wallMesh(plan, wall, wallPaint(plan, wall, anisotropy))

    mesh.userData.surface = MASK_ID.wall
    mesh.receiveShadow = true
    if (cutaway) {
      const group = new THREE.Group()

      cutaway.set(wall, group)
      wallGroups.set(wall.index, group)
      scene.add(group)
    }

    addToWall(wall.index, mesh, trim(plan, wall), ...wallShading(plan, wall))
  }

  for (const [index, item] of plan.items.entries()) {
    // An area of the floor or a wall is part of that surface (in the masks too), not an object.
    if (item.shape === ITEM_SHAPE.FloorZone) {
      scene.add(floorZone(item, anisotropy, floorTilePattern(finish.fittings)))
      continue
    }

    if (item.shape === ITEM_SHAPE.WallZone) {
      if (isWallItem(item) && item.wall !== behind) {
        addToWall(item.wall, wallZone(plan, item, anisotropy))
      }

      continue
    }

    // Furniture the camera would stand in is left out, as a photographer would stand clear of it (so is it in the prompt).
    if (stand && !isWallItem(item) && !isCeilingLight(item.shape) && atCamera(item, stand)) {
      continue
    }

    const on = isLightOn(bare(item), finish.timeOfDay)
    const drawn = isCeilingLight(item.shape)
      ? ceilingFixture(plan, item, on)
      : !isWallItem(item)
        ? model(item, item.worktop ? behindUnit(plan, item) : OPEN_BEHIND, finish.fittings)
        : item.wall !== behind
          ? isMountedShape(item.shape)
            ? hung(plan, item)
            : opening(plan, item)
          : null

    if (!drawn) {
      continue
    }

    // A light that is on glows, and lights the room while there are lights left to spend.
    if (on) {
      lit = switchOn(plan, item, drawn, lit < BUILDER.scene.lights.cap) ? lit + 1 : lit
    }

    if (catalogDesign(item.label, item.style)) {
      drawn.traverse((part) => {
        if (part instanceof THREE.Mesh) {
          part.userData.showConstruction = true
        }
      })
    }

    drawn.userData.item = index

    if (isWallItem(item)) {
      addToWall(item.wall, drawn)
    } else {
      scene.add(drawn)
    }
  }

  return scene
}

/**
 * Where the sun stands, from the time of day and where north is on the plan (as in the northern half of the world): out
 * past the room's east side in the morning, its south side at midday and its west side at golden hour, low then and high
 * at midday; in the evening in front of the room, for the faint light from outside.
 * @param plan - The room.
 */
function sunAt(plan: Plan) {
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
function switchOn(plan: Plan, item: PlanItem, drawn: THREE.Object3D, shines: boolean) {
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

/**
 * Small pictures of several views of the room, drawn by one renderer one at a time (so the page stays responsive),
 * each with whatever blocks it (see `blockingItem`), for choosing which views to make photos of.
 * @param plan - The room.
 * @param shots - The views: the wall each looks at and where its camera stands.
 * @param width - Each picture's width, in pixels (its height is the guide's 4:3).
 * @param onPicture - Takes each picture as it is drawn: its view, a JPEG data URL and the object blocking it, if any.
 * @param stopped - Whether to stop drawing (the pictures are no longer wanted).
 * @throws Error when the browser has no WebGL.
 */
export async function drawViewPictures(
  plan: Plan,
  shots: PlanShot[],
  width: number,
  onPicture: (picture: { shot: PlanShot; url: string; blocking: PlanItem | null }) => void,
  stopped: () => boolean
) {
  const height = Math.round((width * BUILDER.guide.height) / BUILDER.guide.width)
  const canvas = document.createElement("canvas")
  const view = new PlanScene(canvas)

  try {
    for (const shot of shots) {
      // Lets the page paint between pictures (a timer rather than a frame, which a hidden tab never gets).
      await new Promise((resolve) => setTimeout(resolve, 0))

      if (stopped()) {
        return
      }

      const seen = { ...plan, ...shot }

      view.render(seen, width, height, 1)
      onPicture({ shot, url: canvas.toDataURL("image/jpeg", 0.85), blocking: blockingItem(seen) })
    }
  } finally {
    view.dispose(true)
  }
}

/**
 * The object that blocks the camera's view, if any: one filling more than `BUILDER.scene.blockedShare` of the guide,
 * as something standing where the camera stands does (a cabinet in the corner it is taken from).
 * @param plan - The room.
 * @returns The object, or null when the view is open.
 * @throws Error when the browser has no WebGL.
 */
export function blockingItem(plan: Plan): PlanItem | null {
  const [width, height] = [Math.round(BUILDER.guide.width / BUILDER.scene.blockedScale), Math.round(BUILDER.guide.height / BUILDER.scene.blockedScale)]
  const { ids } = renderMasks(plan, width, height)
  const counts = new Map<number, number>()

  for (const id of ids) {
    if (id > 0 && id < MASK_ID.floor) {
      counts.set(id, (counts.get(id) ?? 0) + 1)
    }
  }

  const [id, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [0, 0]

  return count > ids.length * BUILDER.scene.blockedShare ? (plan.items[id - 1] ?? null) : null
}

/**
 * Where each object is in the guide (the 3D view sent for a photo), as a box in shares of the picture. Which objects
 * the camera sees comes from the object mask render (those it doesn't see, or barely, are left out); each box is then
 * the object's whole outline in the view, from its 3D shape, kept inside the picture. A box of only the part that shows
 * made the image model draw a chair half hidden behind a table, or a rail seen side-on, at the wrong size: it fills the
 * box with the whole object, so a box of its visible part shrank it and the next view, seeing all of it, drew it bigger.
 * @param plan - The room.
 * @throws Error when the browser has no WebGL.
 */
export function objectBoxes(plan: Plan): ItemBox[] {
  const { width, height } = BUILDER.guide
  const { ids, camera: view } = renderMasks(plan, width, height)
  const whole = outlines(plan, view)
  const boxes = new Map<number, { count: number; left: number; top: number; right: number; bottom: number }>()

  for (let p = 0; p < ids.length; p++) {
    const id = ids[p]

    if (id === 0 || id >= MASK_ID.floor) {
      continue
    }

    const [x, y] = [p % width, Math.floor(p / width)]
    const box = boxes.get(id - 1) ?? { count: 0, left: x, top: y, right: x, bottom: y }

    box.count++
    box.left = Math.min(box.left, x)
    box.top = Math.min(box.top, y)
    box.right = Math.max(box.right, x)
    box.bottom = Math.max(box.bottom, y)
    boxes.set(id - 1, box)
  }

  return [...boxes.entries()]
    .filter(([, box]) => box.count >= ids.length * BUILDER.minBoxShare)
    .sort(([a], [b]) => a - b)
    .map(([item, box]) => {
      const seen = { left: box.left / width, top: box.top / height, right: (box.right + 1) / width, bottom: (box.bottom + 1) / height }
      const all = whole.get(item)

      // The whole outline, taking in the part that shows (it always should); the part that shows when it can't be had.
      if (!all) {
        return { item, ...seen }
      }

      const full = { item, left: Math.min(all.left, seen.left), top: Math.min(all.top, seen.top), right: Math.max(all.right, seen.right), bottom: Math.max(all.bottom, seen.bottom) }

      return mostlyObscured(full, seen, ids, width, height) ? { ...full, occluded: true } : full
    })
}

/**
 * Identifies an outline largely blocked by other furniture using the depth-tested ID render.
 * A thin or open object alone has few own pixels, so require a loss of visible bounds and a foreground object.
 */
function mostlyObscured(box: ItemBox, seen: Omit<ItemBox, "item">, ids: Uint8Array, width: number, height: number) {
  const fullArea = (box.right - box.left) * (box.bottom - box.top)
  const visibleArea = (seen.right - seen.left) * (seen.bottom - seen.top)

  if (visibleArea > fullArea * BUILDER.occlusion.maxVisibleBoundsShare) {
    return false
  }

  const [left, right] = [Math.floor(box.left * width), Math.ceil(box.right * width)]
  const [top, bottom] = [Math.floor(box.top * height), Math.ceil(box.bottom * height)]
  const minimum = (right - left) * (bottom - top) * BUILDER.occlusion.minForegroundShare
  const own = box.item + 1
  let foreground = 0

  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const id = ids[y * width + x]

      if (id > 0 && id < MASK_ID.floor && id !== own) {
        foreground++
      }
    }
  }

  return foreground >= minimum
}

/**
 * Each object's whole outline in a view, in shares of the picture and kept inside it: the corners of its 3D bounds
 * seen by the camera. An object reaching behind the camera has none (its corners there can't be placed in the picture).
 * @param plan - The room, seen from the view.
 * @param view - The view's camera.
 * @returns The outlines by the object's index in `plan.items`.
 */
function outlines(plan: Plan, view: THREE.Camera) {
  const scene = buildScene(plan, 1)
  const found = new Map<number, { left: number; top: number; right: number; bottom: number }>()
  const clamp = (share: number) => Math.min(1, Math.max(0, share))

  view.updateMatrixWorld()

  for (const child of scene.children) {
    const item = child.userData.item as number | undefined

    if (item === undefined) {
      continue
    }

    const bounds = new THREE.Box3().setFromObject(child)
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(
      (n) => new THREE.Vector3(n & 1 ? bounds.max.x : bounds.min.x, n & 2 ? bounds.max.y : bounds.min.y, n & 4 ? bounds.max.z : bounds.min.z)
    )

    // A corner at or behind the camera would land on the wrong side of the picture.
    if (bounds.isEmpty() || corners.some((corner) => corner.clone().applyMatrix4(view.matrixWorldInverse).z > -0.05)) {
      continue
    }

    const points = corners.map((corner) => corner.project(view))
    const xs = points.map((p) => (p.x + 1) / 2)
    const ys = points.map((p) => (1 - p.y) / 2)

    found.set(item, { left: clamp(Math.min(...xs)), top: clamp(Math.min(...ys)), right: clamp(Math.max(...xs)), bottom: clamp(Math.max(...ys)) })
  }

  dispose(scene)

  return found
}

/**
 * What a pixel of an object mask render holds: 1 + the object's position in `plan.items`, or one of these for the
 * room's surfaces (0 is nothing).
 */
export const MASK_ID = { floor: 250, wall: 251, ceiling: 252 } as const

/**
 * The room as the photo's camera sees it, with every object in its own flat color and no light or shadow: for each
 * pixel, which object is there. It is the exact outline each object should have in the generated photo.
 * @param plan - The room.
 * @param width - The picture's width, in pixels.
 * @param height - The picture's height, in pixels.
 * @param framesOnly - Whether a picture is only its frame (its art, screen or mirror is 0), for correcting colors:
 *   the plan's color is the frame's, and the photo fills the rest.
 * @returns For each pixel, row by row from the top, 1 + the object's index, a `MASK_ID` surface, or 0; and the camera
 *   it was seen with (three.js metres: x across the plan, y up, z down the plan).
 * @throws Error when the browser has no WebGL.
 */
export function renderMasks(plan: Plan, width: number, height: number, framesOnly = false) {
  const view = camera(plan, width, height)
  const [ids] = drawIds(plan, [view], width, height, false, framesOnly)

  return { ids, camera: view }
}

/**
 * The object masks sent with a photo's 3D view, by which the API brings the photo's colors back to the room as
 * planned: `renderMasks` at the 3D view's size, as a PNG whose red channel is each pixel's id (the API's
 * `Builder.MaskIds` must match `MASK_ID`).
 * @param plan - The room, seen from the photo's view.
 * @returns The PNG.
 * @throws Error when the browser has no WebGL or the picture can't be made.
 */
export async function renderMaskPng(plan: Plan): Promise<Blob> {
  const { width, height } = BUILDER.guide
  const { ids } = renderMasks(plan, width, height, true)
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")!
  const image = context.createImageData(width, height)

  canvas.width = width
  canvas.height = height

  for (let i = 0; i < ids.length; i++) {
    image.data.set([ids[i], ids[i], ids[i], 255], i * 4)
  }

  context.putImageData(image, 0, 0)

  return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No masks"))), "image/png"))
}

/**
 * The room with every object in its own flat color and no light or shadow, seen by each camera: for each pixel, which
 * object is there.
 * @param plan - The room.
 * @param cameras - The cameras.
 * @param width - Each picture's width, in pixels.
 * @param height - Each picture's height, in pixels.
 * @param allWalls - Whether the wall behind the plan's own camera is drawn too.
 * @param framesOnly - Whether a picture's art, screen or mirror is 0, leaving only its frame.
 * @returns For each camera, row by row from the top, 1 + the object's index, a `MASK_ID` surface, or 0.
 * @throws Error when the browser has no WebGL.
 */
function drawIds(plan: Plan, cameras: THREE.Camera[], width: number, height: number, allWalls: boolean, framesOnly = false) {
  const renderer = new THREE.WebGLRenderer({ antialias: false })
  const scene = buildScene(plan, 1, allWalls)
  const target = new THREE.WebGLRenderTarget(width, height)
  const rgba = new Uint8Array(width * height * 4)
  const flat = new Map<number, THREE.MeshBasicMaterial>()
  /** The flat material of an id, whose red channel is the id exactly. */
  const look = (id: number, cutoutMask?: THREE.Texture) => {
    if (!flat.has(id)) {
      flat.set(id, new THREE.MeshBasicMaterial({
        color: new THREE.Color().setRGB(id / 255, 0, 0, THREE.LinearSRGBColorSpace),
        side: THREE.DoubleSide,
        alphaMap: cutoutMask ?? null,
        alphaTest: cutoutMask ? PRODUCTS.cutout.alphaTest : 0,
      }))
    }

    return flat.get(id)!
  }

  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  scene.background = new THREE.Color(0, 0, 0)
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) {
      return
    }

    let owner: THREE.Object3D | null = object

    while (owner && owner.userData.item === undefined && owner.userData.surface === undefined) {
      owner = owner.parent
    }

    const owned = owner?.userData.item !== undefined ? owner.userData.item + 1 : (owner?.userData.surface ?? 0)
    const id = framesOnly && object.userData.content ? 0 : owned

    for (const m of [object.material].flat() as THREE.MeshStandardMaterial[]) {
      release(m)
    }

    // The soft shading belongs to no object or surface.
    object.visible = !object.userData.shading

    object.material = look(id, object.userData.cutoutMask as THREE.Texture | undefined)
  })
  renderer.setRenderTarget(target)
  const pictures = cameras.map((view) => {
    const ids = new Uint8Array(width * height)

    renderer.render(scene, view)
    renderer.readRenderTargetPixels(target, 0, 0, width, height, rgba)

    // WebGL reads rows from the bottom.
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        ids[y * width + x] = rgba[((height - 1 - y) * width + x) * 4]
      }
    }

    return ids
  })

  target.dispose()
  dispose(scene)

  for (const m of flat.values()) {
    m.dispose()
  }

  renderer.dispose()
  // Frees the WebGL context now rather than when it is collected: browsers allow only a few at once.
  renderer.forceContextLoss()

  return pictures
}

/**
 * The soft shading along a wall's foot and along its top where it meets the ceiling, just in front of it.
 * @param plan - The room.
 * @param wall - The wall.
 */
function wallShading(plan: Plan, wall: OutlineWall) {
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
function wallMesh(plan: Plan, wall: OutlineWall, paint: THREE.Material) {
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
function floorZone(item: PlanItem, anisotropy: number, tiles: TilePattern) {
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
function wallZone(plan: Plan, item: PlanItem & { wall: number }, anisotropy: number) {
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
function wallPaint(plan: Plan, wall: OutlineWall, anisotropy: number) {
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
function trim(plan: Plan, wall: OutlineWall) {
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
function ceilingDetails(plan: Plan) {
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
 * How a wall is turned: the same turn as its plane, so a model's x runs along the wall from its left end (facing it)
 * and its z points into the room.
 * @param wall - The wall.
 */
function wallTurn(wall: OutlineWall) {
  return -Math.atan2(wall.dy, wall.dx)
}

/**
 * A function that adds a mesh to a group at a point and returns it, for models built of many parts.
 * @param group - The group the meshes go in.
 */
function placer(group: THREE.Group) {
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
function worktopModel(worktop: Worktop, w: number, d: number, h: number, behind: Behind, tiles: TilePattern, waterfall = false, climb?: number) {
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
function opening(plan: Plan, item: PlanItem & { wall: number }) {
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
function hung(plan: Plan, item: PlanItem & { wall: number }) {
  const [w, h, d, bottom] = [item.width / 100, item.height / 100, Math.max(item.depth, 1) / 100, item.elevation / 100]
  // Its own material's look (walnut's grain on wall cabinets, a shelf's oak), textured by `metricUvs` below.
  const paint = surface(item.color, item.material, item.sheen)
  const group = new THREE.Group()
  const block = blockAdder(group, paint)
  const name = item.label.toLowerCase()
  const at = wallPoint(plan, item.wall, item.x)

  const design = catalogDesign(item.label, item.style)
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

/**
 * An object as 3D shows it: without its decorations, which only its photos have (the prompt names them).
 * @param item - The object.
 */
function bare(item: PlanItem): PlanItem {
  return { ...item, decorations: [] }
}

/**
 * One object on the floor as a simple model, placed and turned as on the plan. An L-shaped one is two pieces: the run
 * along its back (with no arm where it meets the leg) and the leg at its right end (a chaise for a sofa); a P-shaped one
 * adds a wider chaise at the leg's front end.
 * @param item - The object.
 */
function model(saved: PlanItem, behind: Behind, roomFittings: RoomFittings) {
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

/** Front profiles and hardware are local to the styled piece; other units keep the room defaults. */
function styledFittings(item: PlanItem, room: RoomFittings): CabinetModelFittings {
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

  if (closetFloorPreset(block, item, dimensions, paint) || laundryFloorPreset(block, item, dimensions, paint) || hallwayFloorPreset(block, item, dimensions, paint) || kidsFloorPreset(block, item, dimensions, paint) || officeFloorPreset(block, item, dimensions, paint) || diningFloorPreset(block, item, dimensions, paint) || bathroomFloorPreset(block, item, dimensions, paint, options.fittings) || coffeeTablePreset(block, item, dimensions, paint) || mediaStandPreset(block, item, dimensions, paint)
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

/**
 * The floor's material: its pattern painted in its color, repeated every `FLOOR_TILE_METRES` (the floor's texture
 * coordinates are in metres).
 * @param plan - The room.
 * @param anisotropy - The sharpest texture filtering the GPU offers.
 */
function floorMaterial(plan: Plan, anisotropy: number) {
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
function tileMaterial(paint: (context: CanvasRenderingContext2D, size: number, relief?: boolean) => void,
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
function release(m: THREE.MeshStandardMaterial) {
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
