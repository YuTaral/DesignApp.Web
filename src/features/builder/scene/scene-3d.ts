import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { BUILDER, ITEM_SHAPE } from "@/lib/constants"
import { type Plan } from "../types"
import { catalogDesign } from "../catalog/catalog-designs"
import { isCeilingLight, isLightOn } from "../room/lights"
import { onProductImageLoaded } from "./product-texture"
import { CUBE_FACES } from "./panorama"
import { isMountedShape, isWallItem } from "../room/builder-store"
import { cameraStand, walls, type OutlineWall } from "../room/room-outline"
import { type Frame } from "../hooks/use-view-zoom"
import { behindUnit, OPEN_BEHIND } from "../room/worktop"
import { floorTilePattern } from "../room/tile-pattern"
import { WHOLE_PICTURE, camera, cubeCamera } from "./camera-3d"
import { aimRoomDetail, ceilingFixture, detailKey, fitRoomShadow, roomDetailLight, sunAt, switchOn } from "./lighting-3d"
import { bare, model } from "./objects-3d"
import { hung, opening } from "./openings-3d"
import { atCamera, flatten, nextFrame } from "./picture-3d"
import { MASK_ID, ceilingDetails, dispose, floorMaterial, floorZone, trim, wallMesh, wallPaint, wallShading, wallZone } from "./room-shell-3d"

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

    roofsOver(scene.children, view)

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
      roofsOver(group.children, view)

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
   * @param lens - Other views than the cube's: how many of its faces (the first, level ones), their height in pixels
   *   (`size` is then their width) and their lens across it in degrees.
   * @param detailed - Whether to apply presentation lighting from one fixed direction.
   * @returns Each face's pixels (RGBA, row by row from the top), in `CUBE_FACES` order; the page gets a frame between
   *   faces, so it keeps responding.
   */
  async renderFaces(
    plan: Plan,
    at: THREE.Vector3,
    size: number,
    sketch = false,
    lens?: { faces: number; height: number; fov: number },
    detailed = false
  ): Promise<Uint8ClampedArray[]> {
    const height = lens?.height ?? size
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

    if (detailed && !sketch) {
      aimRoomDetail(roomDetailLight(scene, plan), cubeCamera(at, [0, 0, -1], [0, 1, 0]))
    }

    this.renderer.setPixelRatio(1)
    this.renderer.setSize(size, height, false)
    copy.width = size
    copy.height = height

    for (const { forward, up } of CUBE_FACES.slice(0, lens?.faces)) {
      this.renderer.render(scene, cubeCamera(at, forward, up, lens?.fov, size / height))
      context.drawImage(this.renderer.domElement, 0, 0)
      faces.push(context.getImageData(0, 0, size, height).data)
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

/** An opening in a room's floor (a stairwell), in the room's own centimetres. */
export type FloorHole = { x: number; y: number; width: number; depth: number }

/**
 * A room placed on a floor: its plan, where its own corner (0, 0) stands in metres, its clockwise turn in degrees, how
 * high its floor is above the ground in metres (for stacked floors) and the openings in its floor.
 */
export type PlacedRoom = { plan: Plan; x: number; z: number; turn: number; base?: number; holes?: FloorHole[] }

/** A floor's rooms drawn together: each room's part of the scene with its walls, and the viewer's key light. */
type FloorScene = { scene: THREE.Scene; parts: { group: THREE.Group; walls: CutawayWalls }[]; detail: THREE.DirectionalLight }

/**
 * Whether two lists put the same rooms in the same places.
 * @param a - One list.
 * @param b - The other.
 */
function samePlaces(a: PlacedRoom[], b: PlacedRoom[]) {
  return a.length === b.length && a.every((room, i) => room.plan === b[i].plan && room.x === b[i].x && room.z === b[i].z && room.turn === b[i].turn
    && (room.base ?? 0) === (b[i].base ?? 0) && JSON.stringify(room.holes ?? []) === JSON.stringify(b[i].holes ?? []))
}

/**
 * The box a floor's rooms fill, in metres.
 * @param rooms - The rooms where they stand.
 */
export function placedBounds(rooms: PlacedRoom[]) {
  const box = new THREE.Box3()
  const up = new THREE.Vector3(0, 1, 0)

  for (const { plan, x, z, turn, base = 0 } of rooms) {
    const angle = THREE.MathUtils.degToRad(-turn)

    for (const [across, along] of [[0, 0], [plan.width, 0], [0, plan.length], [plan.width, plan.length]]) {
      box.expandByPoint(new THREE.Vector3(across, plan.height, along).applyAxisAngle(up, angle).add(new THREE.Vector3(x, base, z)))
    }

    box.expandByPoint(new THREE.Vector3(x, base, z))
  }

  return box
}

/**
 * Closes the roof of a room (its ceiling, with its moulding) while the view walks inside, and opens it again for the orbit.
 * @param children - The room's parts.
 * @param view - The orbit camera, which says whether it stands inside (`userData.inside`).
 */
function roofsOver(children: THREE.Object3D[], view: THREE.Camera) {
  for (const child of children) {
    if (child.userData.roof) {
      child.visible = view.userData.inside === true
    }
  }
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
  const parts = rooms.map(({ plan, x, z, turn, base = 0, holes = [] }, index) => {
    const walls: CutawayWalls = new Map()
    const room = buildScene(plan, anisotropy, true, environment, walls)
    const group = new THREE.Group()
    const sunTargets = new Set(room.children.flatMap((child) => (child instanceof THREE.DirectionalLight ? [child.target] : [])))

    group.position.set(x, base, z)
    group.rotation.y = THREE.MathUtils.degToRad(-turn)
    cutHoles(room, plan, holes)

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

/**
 * Cuts openings (stairwells) in a room's floor, in place.
 * @param room - The room's scene.
 * @param plan - The room.
 * @param holes - The openings, in the room's centimetres.
 */
function cutHoles(room: THREE.Scene, plan: Plan, holes: FloorHole[]) {
  if (holes.length === 0) {
    return
  }

  // The floor is the outline's shape, flipped as `buildScene` does, with each opening cut out of it.
  const floor = room.children.find((child): child is THREE.Mesh => child instanceof THREE.Mesh && child.userData.surface === MASK_ID.floor)

  if (!floor) {
    return
  }

  const shape = new THREE.Shape(plan.outline.map((p) => new THREE.Vector2(p.x / 100, -p.y / 100)))

  for (const { x, y, width, depth } of holes) {
    shape.holes.push(new THREE.Path([[x, y], [x + width, y], [x + width, y + depth], [x, y + depth]].map(([hx, hy]) => new THREE.Vector2(hx / 100, -hy / 100))))
  }

  floor.geometry.dispose()
  floor.geometry = new THREE.ShapeGeometry(shape)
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
export function buildScene(plan: Plan, anisotropy: number, allWalls = false, environment: THREE.Texture | null = null, cutaway?: CutawayWalls) {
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
    // The roof stays open for the orbit; walking inside the room closes it (see `roofsOver`).
    const roof = new THREE.Group()

    roof.add(ceiling, ceilingDetails(plan))
    roof.visible = false
    roof.userData.roof = true
    scene.add(roof)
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
