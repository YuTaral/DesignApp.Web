/** The room builder's and the 360° view's values: sizes, limits, grids, colors and the words it reads labels by. */

import type { Casing, RoomType, SurfaceTexture, TimeOfDay } from "./enums"

/**
 * A room's 360° photo: one equirectangular picture from one spot, drawn from the 3D room as six cube faces, made into a
 * photo by the image model, and looked around in the viewer, whose views can be saved as the room's photos.
 */
export const PANORAMA = {
  /** The 360° view sent to the image model, twice as wide as it is tall (API Constants.Panoramas.Width / Height). */
  width: 4096,
  height: 2048,
  /** Each cube face's width and height when drawing it, in pixels (more than the panorama's 11 px per degree). */
  faceSize: 1536,
  /**
   * An Automatic 360° photo's views, each made into an ordinary photo and joined by the API: how many (the first, level
   * ones of `CUBE_FACES`), their size in pixels, and their lens across their height in degrees, tall enough to reach up
   * the walls and wide enough that neighbours overlap (API Constants.Panoramas.Faces / FaceWidth / FaceHeight / FaceFov).
   */
  photoFaces: 4,
  photoFaceWidth: 1024,
  photoFaceHeight: 1536,
  photoFaceFov: 120,
  /** The fewest pixels an object must show in the 360° view to get a box. */
  minBoxPixels: 200,
  /** How far the camera keeps from the walls, in cm. */
  wallGap: 70,
  /** How far from furniture is clear enough, in cm. */
  enoughClear: 100,
  /** The grid the camera's spot is picked on, in cm. */
  spotStep: 10,
  /** How strongly the spot is drawn to the room's middle among equally clear points (cm of clearance per cm off-centre). */
  middlePull: 0.15,
  /** The furthest the view may start from the panorama's middle, in degrees (Domain Constants.Rooms.MaxPanoramaStartYaw). */
  maxStartYaw: 120,
  /** The steps the start is chosen in, in degrees. */
  startStep: 5,
  /** How far off the start an object still counts towards it, in degrees. */
  startReach: 60,
  /** The viewer's lens across its height, at the start and its limits, in degrees (API Constants.Panoramas.MinFov / MaxFov). */
  startFov: 75,
  minFov: 23,
  maxFov: 90,
  /** The viewer's tilt at the start, and its limit, in degrees (a wide lens tilts less: `maxTilt`). */
  startPitch: -6,
  maxPitch: 80,
  /** Straight up (and down), in degrees of tilt: where every point of the 360° photo's seam meets. */
  straightUp: 90,
  /** A saved view's width over its height, which the viewer has too (API Constants.Panoramas.ViewWidth / ViewHeight). */
  viewAspect: 1024 / 768,
  /** How many degrees the view's edge keeps from the seam behind, where the 360° photo's ends meet. */
  seamMargin: 4,
  /** How many degrees an arrow key turns or tilts the view. */
  keyStep: 5,
  /** How many degrees of lens a wheel step changes, per pixel of scrolling. */
  wheelZoom: 0.03,
} as const

/**
 * The room builder (Domain Constants.Plans and Application Constants.Builder). Walls in metres, objects in
 * centimetres; positions snap to the grid; the 3D view sent for a photo is `guide` pixels (the photo's 4:3, and
 * under the one megapixel the image model charges for).
 */
export const BUILDER = {
  wall: { min: 1, max: 30 },
  /** A room's outline: its most corners, and its shortest wall in centimetres (Domain Constants.Plans.MaxCorners, MinWallSegmentCentimetres). */
  maxCorners: 20,
  minWallCm: 20,
  /** How long a section of wall the "+" pushes out, in centimetres (less on a short wall). */
  sectionCm: 100,
  /** How thick the walls are drawn on the floor plan, in centimetres. */
  planWallCm: 14,
  /** The smallest share of a 3D view an object must cover for its box to be sent with the view (smaller ones are hidden). */
  minBoxShare: 0.001,
  /** A large loss of visible bounds together with foreground mask pixels marks furniture obscured in the shot. */
  occlusion: { maxVisibleBoundsShare: 0.55, minForegroundShare: 0.2 },
  ceiling: { min: 2, max: 6 },
  item: { min: 1, max: 3000 },
  maxItems: 60,
  /** How far a pasted object lands from the one copied, in centimetres (a window or door: a third of it past it). */
  pasteOffset: 30,
  labelLength: 60,
  /** ItemDecorations limit enforced by the plan API. */
  maxDecorations: 8,
  /** Matches the plan item limit in the domain. */
  maxPhotoInstructions: 200,
  materialLength: 40,
  descriptionLength: 300,
  /** The longest extra instructions for the photo (Application Constants.Builder.MaxInstructionsLength). */
  instructionsLength: 500,
  /** The longest description of a photo (the API's MaxTakeNoteLength). */
  noteLength: 500,
  gridCm: 10,
  /** The drag-and-drop type of an object dragged from the catalog onto the plan. */
  dragType: "application/x-designapp-object",
  rotationStep: 90,
  /** How deep an L-shaped object's runs are, as a share of its smaller side (Domain Constants.Plans.LegShare). */
  legShare: 0.5,
  /** How wide a P-shaped object's chaise is, as a multiple of its runs' depth, at most its width (Domain Constants.Plans.ChaiseShare). */
  chaiseShare: 1.7,
  /** How deep a P-shaped object's runs are, as a share of its smaller side (Domain Constants.Plans.PLegShare). */
  pLegShare: 0.4,
  /** The smallest part of an L- or P-shaped object (its run, leg or chaise), in cm (Domain Constants.Plans.MinPartCentimetres). */
  minPart: 20,
  autosaveMs: 1000,
  /** How long a section takes to open or close (its height and fade), in ms; the Collapse classes' duration-200 matches it. */
  foldMs: 200,
  /** How long a failed save waits before it is tried again, in ms. */
  saveRetryMs: 4000,
  guide: { width: 1024, height: 768 },
  /** The exported 1:1 still's 4:3 frame, matching the builder's Photo view. */
  render: { width: 1600, height: 1200 },
  /** How long the 3D view waits after the room last changed before checking whether something blocks its view, in ms. */
  blockedCheckMs: 400,
  /** The width of each view's small picture on the Generate photo screen, in pixels. */
  viewPictureWidth: 240,
  /** How many photos are made at the same time when several views are picked. */
  photosAtOnce: 3,
  /** How long the last photo made is shown before the photo page opens, in ms. */
  photoRevealMs: 1400,
  /** About what the 360° view costs with the real AI, in cents (a 4K photo: $0.036). */
  panoramaCents: 4,
  /** The largest seed of a Generate run (all its photos share one, picked at random): the API's int. */
  maxRunSeed: 2_147_483_647,
  /**
   * The word in a round object's name that makes it a stool in 3D: a round seat on legs, rather than the solid cylinder
   * of a side table or bin (the image model turned solid cylinders into tree-stump stools).
   */
  stoolWord: "stool",
  /**
   * The add dialog's 3D preview of an object: the lens (degrees), the sky's, the sun's and the studio's light and where the sun is,
   * the angle it is first seen from (radians: up from straight down, and round from the front), how much room it is
   * given in the picture, and how near and far it can be zoomed (shares of the distance that fits it).
   */
  orbit: { fov: 40, azimuth: 0.65, polar: 0.9, minPolar: 0.02, maxPolar: 1.48, margin: 1.12, minZoom: 0.7, maxZoom: 4.5, zoomStep: 1.2, turn: Math.PI / 12, maxPixelRatio: 1.5, panStep: 0.15, eyeHeight: 1.6, stride: 0.4, lookDistance: 0.05, insideMinPolar: 0.5, insideMaxPolar: 2.6, cornerInset: 0.7, focusBlur: 4, focusDim: 0.75 },
  preview: { wallFurnitureGap: 12, wallSwing: 0.42, wallMinPolar: 1.25, wallPolar: 1.5, fov: 35, sky: 0.55, sun: 1.3, environment: 0.45, sunAt: [2, 4, 3] as [number, number, number], polar: 1.2, azimuth: 0.6, margin: 1.1, closest: 0.3, farthest: 3 },
  /** The catalog list's 3D pictures: their side in CSS px, and how long the renderer is kept after the last one, in ms. */
  thumbnail: { size: 64, releaseAfter: 2000 },
  /** What names a seat with a curved back wrapping round the sitter (a barrel or horseshoe back). */
  curvedBackWords: /\b(curved|barrel|horseshoe|round)[- ]back/i,
  /** What names a Windsor (spindle-back) seat: a wooden back of thin spindles under a curved rail. */
  windsorWords: /\b(windsor|spindle)\b/i,
  /** What names a metal (a light's material): its frame is drawn in it rather than dark metal. */
  metalWords: /\b(brass|chrome|steel|metal|copper|iron|nickel|gold)\b/i,
  /** What names a seat on a thin metal frame (its material or name): slim black legs under its upholstery. */
  metalFrameWords: /\b(metal|steel|iron)\b/i,
  /** What names an upholstered seat on wooden legs: legs in the wood's color rather than dark. */
  woodLegWords: /\b(oak|walnut|wooden|wood) legs\b/i,
  /** The catalog label for a kitchen island. */
  islandWord: /\bisland\b/i,
  /** What names a kitchen island on legs (furniture style): square posts at its corners. */
  islandLegWords: /\b(with legs|on legs|furniture-style)\b/i,
  /** What names an island with open shelves at one end. */
  openShelfWords: /\bopen shel(f|ves)\b/i,
  /** What names a worktop running down to the floor at both ends (a waterfall edge). */
  waterfallWords: /\bwaterfall\b/i,
  /** What names a round table (a cylinder drawn as a top on a pedestal rather than a solid drum). */
  tableWords: /\btables?\b/i,
  sideTableWords: /\bside tables?\b/i,
  tableTopExclusions: /\b(?:bar cart|airer|ironing board)\b/i,
  tableShapeWords: /\b(?:rectangular|square|circular|round|oval|hexagonal|octagonal)\s+/gi,
  /**
   * Words in a hung object's name that change its 3D model: a picture with "mirror" gets a mirror's glass, one with
   * "tv" a screen; a wall box with "hood" gets a cooker hood's canopy and chimney.
   */
  mirrorWord: "mirror",
  screenWord: "tv",
  hoodWord: "hood",
  /** What names a decorative range hood (a tapering canopy up to the ceiling), rather than a steel cooker hood. */
  rangeHoodWords: "range hood",
  /** The most a hung object may stick out from its wall, in centimetres (Domain Constants.Plans.MaxMountedDepth). */
  maxMountedDepth: 70,
  /** A window's usual height above the floor, in centimetres (Domain Constants.Plans.WindowSill). */
  windowSill: 90,
  /**
   * The 3D view: its fixed colors; the camera's eye height in metres (a photographer's, a little under eye level, with
   * the camera held level so walls stay upright); and the narrowest and widest horizontal view, in degrees, chosen so
   * the far wall fits (an interior photographer's wide lens); and how much of the picture's height is moved below the
   * horizon, as a shift lens does (more floor, less ceiling, walls still upright). The camera's values must match
   * the API's Constants.Builder.Camera, whose photo prompt describes only what this camera sees.
   */
  scene: {
    background: "#FFFFFF", sky: "#FFFFFF", ground: "#9A8F80", pot: "#8C6A4A", glass: "#CFE3EE", metal: "#B9B9B9",
    linen: "#F2EFE8",
    /** A surface with no color of its own in a Realistic photo's flat layout sketch. */
    sketchBlank: "#FFFFFF",
    /** An office chair's base, wheels and arms, whatever its seat's color. */
    chairFrame: "#2A2A2C",
    /**
     * A dining chair, in metres: its seat's height (at most), a wooden seat's thickness and an upholstered one's
     * cushion, its legs' width and how far in from the corners, an upholstered back's depth and corners, how far the
     * back leans (radians), how much a wooden back rest curves round (radians of a circle) and how much of the back's
     * height it takes, and an upholstered chair's dark legs.
     */
    chair: { seat: 0.47, board: 0.035, cushion: 0.08, leg: 0.035, inset: 0.015, backDepth: 0.07, round: 0.03, lean: 0.12, curve: 1.2, rest: 0.45, legs: "#3A2E26",
      /** A stool with a back: its seat as a share of its height (65 cm on a 100 cm stool), and its footrest as a share of the seat's. */
      stoolSeat: 0.68, footrest: 0.4,
      /** A Windsor back's spindles, a metal frame's leg size (m) and color, and wooden legs' color. */
      spindles: 7, metalLeg: 0.018, metal: "#1E1E1E", woodLegs: "#B8864B",
      /** A curved back: how far round the seat it wraps (radians), and its height as a share of the rise above the seat. */
      wrap: 3.4, backShare: 0.75 },
    /** A kitchen island on legs: its corner posts' size (m); an open shelf bay's share of its width (at most `bay` m). */
    island: { post: 0.09, bayShare: 0.25, bay: 0.5, shelves: 2 },
    /**
     * A potted plant, in metres: its pot's height (at most), the soil's and a tree's trunk color and width, from what
     * height it is a tree, how many leaves a low plant's arching ones and a tree's crown have, a crown leaf's length (as a
     * share of the plant's width or height), a leaf's width as a share of its length, how far a low plant's leaves lean
     * out (radians), how much each is turned about itself, the turn between one leaf and the next (the golden angle, so
     * they spread evenly), and the shades of the plant's color its leaves take.
     */
    plant: {
      pot: 0.35,
      soil: "#3B2E25",
      trunk: "#6B5442",
      trunkWidth: 0.03,
      treeFrom: 1.1,
      leaves: 28,
      crownLeaves: 110,
      crownLeaf: [0.18, 0.3],
      leafWidth: 0.7,
      tilt: [0.2, 1.15],
      roll: 0.8,
      golden: 2.39996,
      shades: [0.8, 1, 1.15],
    },
    /** The skirting boards along every wall's foot, in metres. */
    skirting: { height: 0.1, depth: 0.015 },
    /**
     * How rough (unshiny) an object's surface is for its sheen, and painted walls' for the paint's; an object without a
     * sheen keeps `plain`.
     */
    sheen: { plain: 0.85, Matte: 0.92, Satin: 0.55, Gloss: 0.2 },
    paintSheen: { Matte: 0.95, Eggshell: 0.8, Satin: 0.55, Gloss: 0.25 },
    /**
     * How an object's material looks in 3D, found by the first family whose words its material's name holds: how rough
     * and how metallic it is, the fine texture laid over its color (repeated every `tile` metres), how deep that texture's
     * relief is (`bump`, none for flat) and whether it also makes the surface a little shinier and duller in places
     * (`rough`), a clear glossy coat over it (`coat`, 0 to 1), brushed metal's streaked shine (`brushed`), glass's
     * see-through look, and velvet's soft sheen. A material in none of them, or none, is plain. The object's own sheen,
     * when picked, sets its roughness, and a gloss one adds the coat.
     */
    looks: [
      { words: ["chrome", "polished brass"], roughness: 0.18, metalness: 0.95, texture: null, tile: 1 },
      { words: ["stainless"], roughness: 0.32, metalness: 0.6, texture: null, tile: 1, brushed: 0.5 },
      { words: ["brass", "copper", "steel", "aluminium", "iron"], roughness: 0.38, metalness: 0.9, texture: null, tile: 1, brushed: 0.6 },
      { words: ["powder-coated", "metal"], roughness: 0.55, metalness: 0.6, texture: null, tile: 1 },
      { words: ["gloss", "lacquered"], roughness: 0.3, metalness: 0, texture: null, tile: 1, coat: 1 },
      { words: ["painted", "lacquer", "laminate", "matt finish", "acrylic", "enamel", "uPVC"], roughness: 0.6, metalness: 0, texture: null, tile: 1 },
      { words: ["velvet"], roughness: 0.85, metalness: 0, texture: "weave", tile: 0.08, bump: 0.25, velvet: true },
      { words: ["bouclé", "chunky knit", "faux fur", "shaggy", "mohair"], roughness: 1, metalness: 0, texture: "loops", tile: 0.12, bump: 0.9 },
      { words: ["leather"], roughness: 0.45, metalness: 0, texture: "grain-fine", tile: 0.25, bump: 0.25, coat: 0.3 },
      { words: ["rattan", "wicker", "cane", "seagrass", "woven", "jute", "sisal", "rope"], roughness: 0.8, metalness: 0, texture: "rattan", tile: 0.1, bump: 0.9 },
      { words: ["linen", "cotton", "wool", "chenille", "fabric", "upholstered", "viscose", "shade"], roughness: 0.95, metalness: 0, texture: "weave", tile: 0.05, bump: 0.45 },
      { words: ["bold-veined"], roughness: 0.25, metalness: 0, texture: "bold-veins", tile: 1.6, rough: true },
      { words: ["marble", "travertine", "limestone", "soapstone"], roughness: 0.25, metalness: 0, texture: "veins", tile: 0.9, rough: true, bump: 0.09 },
      { words: ["quartz", "terrazzo", "granite", "stone", "slate", "concrete", "microcement", "resin"], roughness: 0.6, metalness: 0, texture: "speckle", tile: 0.4, bump: 0.35, rough: true },
      { words: ["ceramic", "porcelain", "zellige", "glazed"], roughness: 0.3, metalness: 0, texture: null, tile: 1, coat: 0.6 },
      { words: ["terracotta", "tadelakt", "plaster", "brick"], roughness: 0.7, metalness: 0, texture: null, tile: 1 },
      { words: ["glass"], roughness: 0.08, metalness: 0.1, texture: null, tile: 1, glass: true },
      { words: ["oak", "walnut", "ash", "pine", "maple", "teak", "cherry", "veneer", "wood", "bamboo"], roughness: 0.6, metalness: 0, texture: "grain", tile: 0.7, bump: 0.3, rough: true },
    ] satisfies {
      words: string[]
      roughness: number
      metalness: number
      texture: SurfaceTexture | null
      tile: number
      bump?: number
      rough?: boolean
      coat?: number
      brushed?: number
      glass?: boolean
      velvet?: boolean
    }[],
    /**
     * The finishes laid over a material's look: how much a texture's relief tilts the light at full depth, how rough a
     * clear coat is, how see-through glass is, velvet's sheen (how rough it is and how much white it mixes in), and how
     * deep the floor's pattern (board edges, grout) and a finished wall's (brick, tiles, panels, plaster) lie, painted
     * on a canvas of `tileCanvas` pixels a side. The floor lies flat: with relief, the photo copied a dark floor's boards
     * as stripes.
     */
    finish: { relief: 6, coatRoughness: 0.08, glassOpacity: 0.35, velvetRoughness: 0.45, velvetLight: 0.35, floorRelief: 0, wallRelief: 0.8, tileCanvas: 512 },
    /**
     * The soft shading the room's light leaves where things meet: under each object on the floor (how far it reaches
     * past the object, in metres, how dark it is at its darkest, and how much of that under one on legs) and along the
     * foot of each wall and the ceiling's edge (how tall the band is and how dark).
     */
    contact: { reach: 0.14, darkness: 0.49, openShare: 0.39, band: 0.35, bandDarkness: 0.28 },
    /**
     * How bright the whole 3D picture is drawn (1 as lit): a little under, as the image model copies the guide's
     * brightness and a fully lit guide made its photos look washed out.
     */
    exposure: 0.9,
    /** How much the studio light around the room shows in shiny things (metals, gloss) and lights the room at midday. */
    environment: 0.35,
    roomDetail: { key: 0.42, sky: 0.7, reflection: 0.19, shadowMargin: 0.35, offset: [-2.4, 1.25, 2.2] as [number, number, number] },
    /**
     * The room's architecture, in metres: the crown's and the rails' height and depth, the wainscoting's panels (their
     * frame's width, how far a panel sits in, and beadboard's board width), each casing's width (none for plain), the
     * beams' size and spacing, the coffers' size, the tray border's width and drop, and how much darker a recess's
     * inside and the space beyond an archway are than their color.
     */
    trim: {
      crown: { height: 0.09, depth: 0.06 },
      rail: { height: 0.045, depth: 0.02 },
      panel: { frame: 0.09, inset: 0.012, board: 0.09, depth: 0.012 },
      casing: { Plain: 0, Simple: 0.07, Wide: 0.12, Ornate: 0.16 } satisfies Record<Casing, number>,
      casingDepth: 0.02,
      beam: { width: 0.15, height: 0.2, every: 0.9 },
      coffer: { size: 1.2, rib: 0.12, depth: 0.1 },
      tray: { border: 0.5, drop: 0.15 },
      recessShade: 0.55,
      beyond: "#3B3632",
    },
    /**
     * Cabinets' fittings, in metres: about how wide a door is; a shaker frame's width and a fluted door's reed spacing;
     * a bar handle's length and a knob's radius (all handles stand out by `handleOut`); a sink's and a vessel basin's
     * size and how deep a farmhouse sink's apron is; and the glass of glass doors.
     */
    fittings: {
      door: 0.6,
      frame: 0.06,
      reed: 0.025,
      bar: 0.16,
      knob: 0.018,
      handleOut: 0.025,
      sink: { width: 0.6, depth: 0.42, apron: 0.22 },
      basin: { width: 0.45, depth: 0.35, vessel: 0.14 },
      glass: "#BFD3DC",
      bowl: "#F7F7F5",
      /** A fitted cabinet's plinth, in metres: its height (at most a share of the unit), how far it is set back, and how dark. */
      plinth: { height: 0.1, inset: 0.05, shade: 0.75 },
      /** A chest's drawers, in metres: about how tall each is, at most how many rows, and the gap between rows. */
      drawers: { height: 0.2, most: 6, gap: 0.006 },
      /**
       * An open bookcase, in metres: its boards' thickness, its plinth, how far apart its shelves are, how much of each
       * shelf holds books, the books' thickness and height (shares of the space above the shelf, at most `tallest`),
       * and their muted colors.
       */
      shelf: {
        board: 0.02,
        kick: 0.06,
        every: 0.36,
        filled: 0.75,
        book: { thin: 0.018, thick: 0.045, short: 0.6, tall: 0.92, tallest: 0.32 },
        colors: ["#7A4A3A", "#3E5A6E", "#C9B79C", "#5E6B4E", "#8C8C8C", "#B05E3C", "#2F3A45", "#D8D2C4", "#6B2E2E"],
      },
      /**
       * A built-in appliance's front, in metres: how tall an oven, a microwave and a coffee machine are, how high a tall
       * unit's lowest one starts, the smallest gap worth a door around them, an induction hob's size, and their steel, dark
       * glass, the hob's zones' and a coffee machine's recess colors.
       */
      appliance: {
        oven: 0.6,
        microwave: 0.38,
        coffee: 0.45,
        tallStart: 0.82,
        doorMin: 0.15,
        hob: { width: 0.58, depth: 0.5, zone: 0.09 },
        steel: "#B4B6B8",
        glass: "#1B1C1F",
        zone: "#3A3C40",
        recess: "#0E0E10",
      },
    },
    /**
     * The 3D view's light at each time of day, so the photo's guide already has its mood: the sun's color and strength,
     * and the sky's and the room's soft light (the studio light around the room, `environment`, follows the sky's).
     * The sun carries more of the light than the sky, so shapes read by their shading.
     */
    moods: {
      Morning: { sun: "#EAF2FF", sunPower: 1.8, sky: 1.3, ambient: 0.2 },
      Midday: { sun: "#FFFFFF", sunPower: 2.0, sky: 1.35, ambient: 0.2 },
      GoldenHour: { sun: "#FFC48A", sunPower: 2.3, sky: 1.1, ambient: 0.18 },
      Evening: { sun: "#9DB4D6", sunPower: 0.15, sky: 0.4, ambient: 0.12 },
    } satisfies Record<TimeOfDay, { sun: string; sunPower: number; sky: number; ambient: number }>,
    /**
     * A painting's stand-in face: one plain mid tone, so the painting stands out from the wall without giving the image
     * model a picture to copy (it copied a patterned face almost exactly).
     */
    art: "#8E9296",
    /**
     * The ceiling light's stand-in, at the room's middle, in metres: a pendant's cord and shade, a chandelier's ring of
     * candle lights, a flush light's disc, spotlights set into the ceiling a spacing apart, or a rail of track lights.
     * `clear` is the room it needs around its middle, in cm.
     */
    /**
     * A window's curtains and blinds in 3D, in metres: curtains hang from a rod above the window (reaching past its
     * sides, but no closer than `rodGap` to a corner) to the sill or the floor, each side's panel a share of the window's width with folds; sheers are seen
     * through; blinds cover the window's top half, venetian and vertical ones in slats. A covering with no fabric named
     * looks like `fabric`.
     */
    coverings: {
      rodAbove: 0.12, rodPast: 0.22, rodGap: 0.02, rodRadius: 0.012, out: 0.1, panelShare: 0.3, minPanel: 0.3, folds: 7, foldDepth: 0.03,
      belowSill: 0.1, sheer: "#F7F5F0", sheerOpacity: 0.55, blindShare: 0.5, slat: 0.05, verticalSlat: 0.09, fabric: "fabric",
    },
    /**
     * A kitchen worktop in 3D, in metres: its slab and its overhang at the front, how high an upstand and a full backsplash
     * reach, the gap a backsplash keeps below a window's sill, how far behind a unit a window counts as over it, and how
     * near a wall a unit's back must be to have a backsplash.
     */
    /**
     * How a box's edges are eased, in metres: the radius as a share of its thinnest side, at least `least` and at most
     * `most`, on boxes whose thinnest side is at least `thinnest` (thinner parts stay sharp), in `segments` steps.
     */
    bevel: { share: 0.15, least: 0.002, most: 0.006, thinnest: 0.012, segments: 2 },
    worktop: { thickness: 0.04, overhang: 0.02, upstand: 0.1, splash: 0.6, belowSill: 0.02, behind: 0.25, against: 0.1 },
    /** How far the Ceiling tab tilts the 3D view up from the photo's, in degrees, so the ceiling and its light show. */
    ceilingTilt: 32,
    /**
     * Lights in 3D, in metres. A ceiling light's model is sized by the object: a pendant's shade is its width across and
     * at most `shadeShare` of its drop; a chandelier's ring a share of its width; a track's rail and heads, and a recessed
     * spotlight's disc, are fixed. A light that is on glows in the room's light color (`tones`) and lights the room: one
     * point light each, up to `cap` (more only glow), as strong as `ceiling` or `lamp`
     * and reaching as far; one with many spotlights or heads is stronger, at most `most` times. Off, its bulb or shade
     * glows just `off`.
     * `clear` keeps a light added in a room's middle that far (cm) inside its walls.
     */
    lights: {
      shade: "#F4F1EA", metal: "#3A3A3A", clear: 60,
      /** How far apart, in cm, the Ceiling tab puts a new light from the room's others (the nearest free spot to the middle). */
      apart: 60,
      pendant: { cord: 0.006, shadeShare: 0.45 },
      chandelier: { ringShare: 0.4, arms: 6, candle: 0.04 },
      /** A glass lantern or bell jar: its glass's opacity, and its cap's and bottom ring's height as a share of its own. */
      lantern: { glass: 0.28, cap: 0.12 },
      /** A starburst chandelier: how many rods burst from its middle, and its bulbs' size at their tips (m). */
      starburst: { rods: 28, bulb: 0.018 },
      /** A linear chandelier: how many bulbs hang along its bar. */
      linear: { bulbs: 5 },
      spot: { radius: 0.045 },
      track: { rail: 0.03, can: 0.05 },
      tones: { Warm: "#FFD6A8", Neutral: "#FFF0DE", Cool: "#EDF3FF" },
      cap: 12,
      glow: 0.9, off: 0.12,
      ceiling: { intensity: 1.6, distance: 7, most: 2.5 },
      lamp: { intensity: 1.2, distance: 5 },
      /** How far above a piece of furniture its table lamp's glow sits, how big it is, and its light against a floor lamp's. */
      tableLamp: { above: 0.3, radius: 0.06, share: 0.45 },
    },
    /**
     * The sun: how far out it stands beyond the room (shares of the room's size) and how high, low in the morning and at
     * golden hour, high at midday; in the evening only a faint, cool light from outside.
     */
    sun: { out: 2.5, low: 0.9, high: 3.2, night: "#9DB4D6" },
    /** A decorative range hood: its bottom band's height (m) and how far it narrows at the ceiling (a share of its bottom). */
    rangeHood: { band: 0.06, narrow: 0.6 },
    eyeHeight: 1.45, inset: 0.05, minFov: 80, maxFov: 100, fitDepthShare: 0.5, lensShift: 0.28,
    /** Back up the level, straight-on camera by up to this share of its distance, keeping the far wall framed. */
    middlePullback: 0.35,
    /** Leave this share of the open wall clear of the projected picture at its edges. */
    openingFit: 0.9,
    /**
     * How near the camera (in cm) an object can stand and still be drawn: one nearer, such as a sideboard against the
     * wall the camera stands by, is left out, as a photographer would stand clear of it (the API's Camera.Clearance).
     */
    cameraClearance: 30,
    /**
     * A corner camera's fixed horizontal view and how far it is turned from looking straight at the wall in view, in
     * degrees (the API's Camera.CornerFov and CornerTurn): together they reach from the side wall it stands by to the
     * near wall.
     */
    cornerFov: 90, cornerTurn: 45,
    /** The tighter corner lens and maximum rearward travel for level views in rectangular rooms. */
    fittedCornerTurn: 36, cornerPullback: 0.2,
    /** The least distance to the wall in view used to fit the lens or turn towards it, in cm (the API's Camera.MinFitDistance). */
    minFitDistance: 50,
    /**
     * The share of the picture one object may fill before the 3D view warns that it blocks the view (something standing
     * where the camera is, such as a cabinet in its corner); and how much smaller than the guide the check draws. In
     * twelve test rooms a blocked corner filled 55–67% and an open view at most 24%.
     */
    blockedShare: 0.4, blockedScale: 8,
  },
  start: { roomType: "LivingRoom" as RoomType, wall: "#F4F1EA" },
  wallColors: [
    "#FFFFFF", "#F4F1EA", "#EFE6CF", "#E8E2D6", "#E8DCC8", "#D8C3A5", "#E9CFC7", "#F2D46B",
    "#C8C8C8", "#A8B89A", "#7D8B6A", "#9DB4C0", "#4A6274", "#2E4057", "#B5543C", "#3A3A3A",
  ],
  /** Colors offered for each floor type: the usual ones for what it is made of (any other can be picked too). */
  floorColors: {
    Wood: [
      "#E8DCC8", "#D8C3A5", "#C9A27E", "#B89B7A", "#B8864B", "#8C6A4A", "#6B4A2E", "#4A3424",
      "#F4F1EA", "#D9C7A8", "#C8C8C8", "#A9A9A9", "#8A8580", "#5A5A5A", "#2F2C2A", "#A0522D",
    ],
    Parquet: [
      "#E8DCC8", "#D9B88F", "#C9A27E", "#B89B7A", "#B8864B", "#A0703F", "#8C6A4A", "#6B4A2E",
      "#4A3424", "#F4F1EA", "#D8C3A5", "#C8B8A0", "#8A8580", "#5A5A5A", "#2F2C2A", "#7A3E2A",
    ],
    Tiles: [
      "#FFFFFF", "#F4F1EA", "#E8E2D6", "#D8D2C6", "#C8C8C8", "#A9A9A9", "#8A8580", "#5A5A5A",
      "#2F2C2A", "#1E1E1E", "#C8704A", "#B5543C", "#9DB4C0", "#4A6274", "#A8B89A", "#2E4057",
    ],
    Stone: [
      "#F4F1EA", "#E8E2D6", "#D8CFC0", "#C9BBA5", "#B8A88E", "#A89A86", "#C8C8C8", "#9A9A9A",
      "#7A7A78", "#5A5A5A", "#3E3E3E", "#2A2A2A", "#8C7B6B", "#6B5B4B", "#A8B0B8", "#556270",
    ],
    Concrete: [
      "#E0DED8", "#D0CEC8", "#C0BEB8", "#B0AEA8", "#A09E98", "#8F8D88", "#7E7C78", "#6E6C68",
      "#5E5C58", "#4E4C48", "#3E3C38", "#2E2C2A", "#C8C0B0", "#B8B0A0", "#A8B0B0", "#98A0A0",
    ],
    Carpet: [
      "#F4F1EA", "#E8DCC8", "#D8C3A5", "#C8B8A0", "#A89A86", "#8A8580", "#5A5A5A", "#2F2C2A",
      "#9DB4C0", "#4A6274", "#2E4057", "#A8B89A", "#4F6B3A", "#B5543C", "#7A2E3A", "#C9A27E",
    ],
    Vinyl: [
      "#E8DCC8", "#D8C3A5", "#C9A27E", "#B89B7A", "#B8864B", "#8C6A4A", "#6B4A2E", "#4A3424",
      "#F4F1EA", "#D8D2C6", "#C8C8C8", "#A9A9A9", "#8A8580", "#5A5A5A", "#2F2C2A", "#9DB4C0",
    ],
  },
  /** How high wainscoting and the dado rail reach, and how far below the ceiling a picture rail runs, in cm (Domain Constants.Plans). */
  wainscotHeight: 90,
  pictureRailDrop: 30,
  /** Colors offered for exposed beams: woods, from pale to dark, then painted. */
  beamColors: [
    "#D8C3A5", "#C9A27E", "#B8864B", "#8B6A4A", "#6B4A2E", "#4A3424", "#2F2C2A", "#F4F1EA",
  ],
  /** Colors offered for the ceiling. */
  ceilingColors: [
    "#FFFFFF", "#FAFAF7", "#F4F1EA", "#EFE6CF", "#E8DCC8", "#E8E2D6", "#D8C3A5", "#C8C8C8",
    "#A8B89A", "#9DB4C0", "#4A6274", "#2E4057", "#8A8580", "#5A5A5A", "#3A3A3A", "#1E1E1E",
  ],
  /**
   * Lights (Domain Constants.Plans): what names something that gives light (a wall sconce, a table lamp, under-cabinet
   * lights), and how far apart spotlights in a row or grid and a track's spot heads are, in cm.
   */
  lightWords: /\b(lamps?|lights?|sconces?|chandeliers?|lanterns?)\b/i,
  /** What names a glass lantern or bell jar pendant (a glass case round its bulb, not a shade). */
  lanternWords: /\b(lanterns?|bell jars?)\b/i,
  /** What names a clear glass globe pendant. */
  glassGlobeWords: /\bglass globes?\b/i,
  /** What names a starburst (sputnik) chandelier: rods bursting from its middle, a bulb at each tip. */
  starburstWords: /\b(starburst|sputnik)\b/i,
  /** What names a linear chandelier: bulbs hanging along a bar. */
  linearWords: /\blinear\b/i,
  /** What names fitted cabinetry (not a mirror cabinet), a kitchen sink unit and a vanity in an object's name (Domain Constants.Plans). */
  cabinetWords: /^(?!.*\bmirror).*\b(cabinets?|units?|vanity|vanities|island|dishwasher|oven tower|drawers)\b/i,
  sinkWords: /\bsink\b/i,
  /** What names a built-in appliance in a unit's name: an oven (two of them), a microwave, a coffee machine, a hob. */
  ovenWords: /\bovens?\b/i,
  twoOvensWords: /\b(two|double)\b[^,]*\bovens?\b/i,
  microwaveWords: /\bmicrowaves?\b/i,
  coffeeWords: /\bcoffee machines?\b/i,
  hobWords: /\b(hobs?|cooktops?)\b/i,
  /** What names an open bookcase (drawn with shelves and books rather than as a closed box). */
  shelfWords: /\b(bookshel(f|ves)|bookcases?|shelving|étagères?)\b/i,
  /** What names open shelves that hold books; others (a closet's, shoe or laundry shelving) are drawn empty. */
  bookWords: /\b(bookshel(f|ves)|bookcases?|room divider|étagères?)\b/i,
  /** What names an upholstered seat in a chair's material or name (drawn padded rather than wooden). */
  upholsteredWords: /\b(upholster\w*|velvet|linen|fabric|bouclé|leather|cotton|wool|chenille|tufted|padded|cushioned)\b/i,
  /** What names free-standing furniture with doors or drawers (drawn with fronts like fitted cabinets). */
  frontedWords: /\b(wardrobes?|armoires?|nightstands?|bedside (tables?|cabinets?)|sideboards?|dressers?)\b/i,
  /** What names a unit whose front is rows of drawers rather than doors. */
  drawerWords: /\b(drawers?|nightstands?|bedside|dressers?)\b/i,
  vanityWords: /\b(vanity|vanities)\b/i,
  spotSpacing: 120,
  trackHeadSpacing: 50,
  /** A ceiling light's mark on the plan, in cm: its bulbs' and spots' size, and its colors (a warm yellow). */
  lightMark: { bulb: 7, spot: 5, dot: 1.6, fill: "#FFE6A3", stroke: "#B7791F" },
  /** How many steps the room builder can undo. */
  undoSteps: 100,
  /**
   * Changes closer together than this, in ms, are one step to undo: a drag, or typing a name, comes back whole. A pause
   * starts the next step.
   */
  undoMergeMs: 500,
  /** The one choice the "None" chip of a material stands for. */
  none: "none",
  /** The choice the "All" chip of the walls' finish stands for: a change for every wall. */
  allWalls: "all",
  /** Colors offered for windows and doors: frames and door leaves. */
  frameColors: [
    "#FFFFFF", "#F4F1EA", "#E8DCC8", "#C8C8C8", "#8A8580", "#3A3A3A", "#1E1E1E", "#B8864B",
    "#8C6A4A", "#6B4A2E", "#A8B89A", "#4F6B3A", "#9DB4C0", "#4A6274", "#2E4057", "#8C3B2E",
  ],
} as const

/** The floor plan of several rooms: distances in centimetres. */
/** The homes a new floor can start with, and the rooms each one gets, in order (an empty floor gets none). */
export const FLOOR_HOMES = {
  empty: [],
  studio: ["LivingRoom", "Bathroom"],
  oneBed: ["LivingRoom", "Kitchen", "Bedroom", "Bathroom", "Hallway"],
  twoBed: ["LivingRoom", "Kitchen", "DiningRoom", "Bedroom", "KidsRoom", "Bathroom", "Hallway"],
  family: ["LivingRoom", "Kitchen", "DiningRoom", "Bedroom", "Bedroom", "KidsRoom", "HomeOffice", "Bathroom", "Hallway", "Laundry"],
} as const satisfies Record<string, readonly RoomType[]>

/** A home a new floor can start with. */
export type FloorHome = keyof typeof FLOOR_HOMES

/**
 * The colors a new floor's rooms share: the walls, the floor of the dry rooms (parquet) and the tiles of the wet ones (kitchen,
 * bathroom, laundry), so the rooms look like one home.
 */
export const FLOOR_STYLES = {
  warm: { wall: "#E8E2D6", floor: "#C9A27E", tiles: "#D8D0C4" },
  light: { wall: "#F4F1EA", floor: "#D8C3A5", tiles: "#E3E3E0" },
  sage: { wall: "#A8B89A", floor: "#B89B7A", tiles: "#C5CDBA" },
  dark: { wall: "#C8C8C8", floor: "#6B4A2E", tiles: "#5A5A5A" },
} as const

/** A color style of a new floor. */
export type FloorStyle = keyof typeof FLOOR_STYLES

/** What a new floor's rooms start with: doors, windows and furniture; only doors and windows; or nothing. */
export const FLOOR_LAYOUTS = ["furnished", "shell", "empty"] as const

/** A starting layout of a new floor's rooms. */
export type FloorLayout = (typeof FLOOR_LAYOUTS)[number]

/** The three colors a new floor's rooms share (a style's, or the user's own). */
export type FloorColors = { wall: string; floor: string; tiles: string }

/** How a home's rooms connect: the pairs with a door between them (by place in `FLOOR_HOMES`) and the room the front door is in. */
export type FloorLink = { doors: readonly (readonly [number, number])[]; entry: number }

/** How a home's rooms connect. */
export const FLOOR_LINKS: Record<FloorHome, FloorLink> = {
  empty: { doors: [], entry: 0 },
  studio: { doors: [[0, 1]], entry: 0 },
  oneBed: { doors: [[0, 1], [0, 4], [2, 4], [3, 4], [2, 3]], entry: 4 },
  twoBed: { doors: [[0, 6], [0, 1], [0, 2], [3, 6], [4, 6], [5, 6], [4, 5]], entry: 6 },
  family: { doors: [[0, 8], [0, 2], [0, 1], [2, 6], [1, 9], [3, 8], [3, 7], [7, 8], [4, 8], [5, 8]], entry: 8 },
}

/**
 * Where each room of a home goes on the floor, in centimetres from its top left corner, with its turn (a room's back wall,
 * with its windows, faces up, right, down or left for 0, 90, 180 or 270), and the sizes some rooms take in the home, in
 * metres, instead of their usual (width, length). The rooms touch where they share a door, the hallway stands in the middle
 * of the floor with its far end at the bottom (the front door), and every room that needs a window has an outer wall for it.
 */
export const FLOOR_PLANS: Record<FloorHome, { places: readonly { x: number; y: number; turn: number }[]; sizes?: Record<number, readonly [number, number]> }> = {
  empty: { places: [] },
  studio: { places: [{ x: 0, y: 0, turn: 0 }, { x: 440, y: 0, turn: 0 }] },
  oneBed: {
    sizes: { 2: [5.4, 4.2], 4: [1.6, 5.4] },
    places: [{ x: 580, y: 540, turn: 90 }, { x: 580, y: 110, turn: 0 }, { x: 0, y: 540, turn: 270 }, { x: 240, y: 260, turn: 0 }, { x: 420, y: 540, turn: 0 }],
  },
  twoBed: {
    sizes: { 3: [5.4, 4.2], 5: [3.4, 2.4], 6: [1.6, 5.4] },
    places: [{ x: 280, y: 0, turn: 0 }, { x: 720, y: 110, turn: 0 }, { x: -80, y: 0, turn: 0 }, { x: 0, y: 540, turn: 270 }, { x: 580, y: 780, turn: 180 }, { x: 580, y: 540, turn: 0 }, { x: 420, y: 540, turn: 0 }],
  },
  family: {
    sizes: { 3: [5.4, 4.2], 4: [5.4, 4.2], 5: [3, 3], 7: [3.4, 2.4], 8: [1.6, 8.4] },
    places: [
      { x: 280, y: 0, turn: 0 }, { x: 720, y: 110, turn: 0 }, { x: -80, y: 0, turn: 0 }, { x: 0, y: 540, turn: 270 }, { x: 580, y: 540, turn: 90 },
      { x: 580, y: 1080, turn: 90 }, { x: -380, y: 250, turn: 0 }, { x: 80, y: 1080, turn: 0 }, { x: 420, y: 540, turn: 0 }, { x: 1200, y: 320, turn: 0 },
    ],
  },
}

/** The rooms of a new floor whose floor is tiled (kitchen, bathroom, laundry); the others have parquet. */
export const FLOOR_WET_ROOMS: readonly RoomType[] = ["Kitchen", "Bathroom", "Laundry"]

/** Layout numbers for a new floor, in centimetres: the shortest wall two rooms must share, the door-position step, the door's clearance. */
export const FLOOR_FIT = { minShared: 110, step: 10, doorEdge: 10, swing: 90 } as const

export const FLOOR_PLAN = {
  /** How much the plan blurs the rooms that are not selected (the filter's standard deviation, in centimetres). */
  blur: 28,
  /** How thick the slab between two stacked floors is, in metres (the 3D view of all floors). */
  slab: 0.25,
  /** The height a floor without rooms takes in the stack, in metres. */
  emptyHeight: 2.6,
  /** Positions snap to this grid. */
  grid: 5,
  /** An edge this close to another room's snaps to it. */
  snap: 30,
  /** The gap between neighbouring rooms, their shared wall (Domain Constants.Floors.WallGap). */
  wallGap: 14,
  /** The space shown around the rooms. */
  margin: 120,
  /** A press on a room that travels less than this, in screen px, is a click. */
  clickPx: 5,
  /** The size shown while the floor has no rooms. */
  empty: { width: 800, height: 500 },
  /** Arrow keys move the chosen room this far (Shift: `fineStep`). */
  step: 10,
  fineStep: 1,
  /** The size of a room's name on the screen, in CSS px. */
  textPx: 14,
} as const
