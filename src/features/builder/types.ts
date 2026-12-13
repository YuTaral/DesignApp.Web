import type {
  Backsplash,
  Basin,
  CabinetFronts,
  Casing,
  CeilingStyle,
  CoveringKind,
  CurtainLength,
  CurtainStyle,
  FloorType,
  HandleStyle,
  Hardware,
  ItemForm,
  ItemShape,
  KitchenLower,
  KitchenMiddle,
  KitchenPanel,
  KitchenSink,
  KitchenTap,
  KitchenUpper,
  LightTone,
  Moulding,
  ObjectStyle,
  PaintSheen,
  PhotoLook,
  PlanSide,
  RoomType,
  Sheen,
  TilePattern,
  TimeOfDay,
  ViewCorner,
  Wainscot,
  WallFinish,
  WorktopSpot,
} from "@/lib/constants"

// The builder's types, mirroring the API's plan requests and responses (calls are in api.ts).

/**
 * One object placed in a built room (mirrors the API's PlanItemRequest). Sizes and positions are in centimetres. A
 * window or door is on a `wall` instead of the floor: `x` is its middle along that wall, from the wall's left end as
 * seen from inside the room facing it, `y` is 0, and `elevation` is how high its bottom is above the floor.
 */
export type PlanItem = {
  /** What it is, such as "sofa". */
  label: string
  /** How it is drawn in 3D. */
  shape: ItemShape
  /** Its middle across the room, from the back-left corner seen from above. */
  x: number
  /** Its middle along the room (towards the viewer). */
  y: number
  /** Its width (across, before turning). */
  width: number
  /** Its depth (along, before turning). */
  depth: number
  /** Its height. */
  height: number
  /** Its turn, clockwise from above: 0, 90, 180 or 270 degrees. */
  rotation: number
  /** Its color, "#RRGGBB". */
  color: string
  /** The number of the wall a window or door is on; null (or missing) for objects on the floor. */
  wall?: number | null
  /** A window's height above the floor; 0 for everything else. */
  elevation: number
  /** Its outline from above: a rectangle, an L (sofas, tables, cabinets), a P (corner sofas) or an ellipse (tables, rugs). */
  form: ItemForm
  /** An L- or P-shaped object's parts, each sized on its own; null (or missing) for other outlines. */
  parts?: ItemParts | null
  /** The small things on it, such as "cushions", which the photo shows on it; missing or empty for none. */
  decorations?: string[]
  /** Optional instructions scoped to this item in generated photos. */
  photoInstructions?: string | null
  /** Optional design style; older plans use the catalog model. */
  style?: ObjectStyle | null
  /** What it is made of or covered in, such as "velvet"; missing or empty when only its color says. */
  material?: string
  /** A window's curtains or blinds; missing or null for none, and for other objects. */
  covering?: WindowCovering | null
  /** A kitchen unit's worktop and backsplash; missing or null for none, and for other objects. */
  worktop?: Worktop | null
  /** Whether a lamp or light is switched on; missing or null to follow the time of day (on in the evening). */
  lit?: boolean | null
  /** How shiny it is; missing or null when not said. */
  sheen?: Sheen | null
  /** The uploaded product it was made from, whose image is drawn on it; missing or null for everything else. */
  productId?: string | null
  /** A fitted kitchen's modules, left to right; missing or null for everything else. */
  kitchen?: KitchenLayout | null
}

/** How one row of a module's wall cabinets is drawn (mirrors KitchenWallStyleRequest). */
export type KitchenWallStyle = {
  /** The row's height in cm; 0 for as high as the space leaves it. */
  height: number
  /** Its door style; missing or null for the room's. */
  front?: CabinetFronts | null
  /** Its handles; missing or null for the room's. */
  handles?: HandleStyle | null
  /** Its color as #RRGGBB; missing or null for the kitchen's. */
  color?: string | null
}

/** One module of a fitted kitchen (mirrors KitchenColumnRequest). */
export type KitchenColumn = {
  /** Its width along the run, in cm: a share of the object's width. */
  width: number
  lower: KitchenLower
  /** Base or tall cabinet handles, inherited from the room when absent. */
  lowerHandles?: HandleStyle | null
  middle: KitchenMiddle
  /** What hangs on the wall: the first (lower) row. */
  upper: KitchenUpper
  /** What hangs above the first row; missing for none. */
  upper2?: KitchenUpper
  /** How the first row is drawn; missing for the room's style. */
  upperStyle?: KitchenWallStyle
  /** How the second row is drawn; missing for the room's style. */
  upper2Style?: KitchenWallStyle
}

/** A fitted kitchen's modules, left to right, and how far its backsplash climbs the wall (mirrors KitchenRequest). */
export type KitchenLayout = { columns: KitchenColumn[]; panel?: KitchenPanel }

/** A kitchen unit's worktop and the backsplash behind it (mirrors WorktopRequest). */
export type Worktop = {
  material: string
  color: string
  backsplash: Backsplash
  /** The tiles' or glass's color (an upstand or the worktop up the wall is the worktop's). */
  backsplashColor: string
  /** The selected tile shape and layout, or the room default. */
  backsplashTiles?: TilePattern | null
}

/** What a window is dressed with (mirrors WindowCoveringRequest). */
export type WindowCovering = {
  kind: CoveringKind
  style?: CurtainStyle
  color: string
  /** What it is made of, such as "linen"; empty for none named. */
  fabric: string
  /** How far curtains hang (blinds cover the window). */
  length: CurtainLength
}

/** A wall of a built room in its own finish and color, instead of the room's (mirrors WallLookRequest). */
export type WallLook = {
  /** The wall's number. */
  wall: number
  finish: WallFinish
  color: string
}

/**
 * A built room's architecture, for the whole room (mirrors RoomDetailsRequest): its ceiling's shape and beams' color,
 * the mouldings along its walls (each once, in order), the panelling on their lower part and the casings around its
 * doors, windows and archways, all in the trim color.
 */
export type RoomDetails = {
  ceiling: CeilingStyle
  beamColor: string
  mouldings: Moulding[]
  wainscot: Wainscot
  casing: Casing
}

/**
 * How a built room is fitted, for the whole room (mirrors the Domain's RoomFittings): its cabinets' door style (and
 * glass upper cabinets), their handles, the metal of the handles, taps and fittings, the kitchen sink and tap, the
 * vanity's basin, and how its tiles are laid.
 */
export type RoomFittings = {
  fronts: CabinetFronts
  glassUppers: boolean
  handles: HandleStyle
  hardware: Hardware
  sink: KitchenSink
  tap: KitchenTap
  basin: Basin
  tiles: TilePattern
  /** An independent floor tile shape and layout, or the room default. */
  floorTiles?: TilePattern | null
  /** The kitchen's shared backsplash pattern, or the room default. */
  backsplashTiles?: TilePattern | null
  /** The tiled walls' (and wall areas') pattern, or the room default. */
  wallTiles?: TilePattern | null
}

/**
 * How a built room's walls and ceiling are finished and lit, and when its photo is taken (mirrors RoomFinishRequest):
 * the walls' finish (in the room's wall color), the walls in their own finish and color, the ceiling's and the trim's
 * colors, and its architecture.
 */
export type RoomFinish = {
  walls: WallFinish
  /** The walls in their own finish and color, each at most once. */
  ownWalls: WallLook[]
  ceilingColor: string
  /** The trim's color: skirting, mouldings, wainscoting and casings (windows and doors keep their own colors). */
  trimColor: string
  timeOfDay: TimeOfDay
  /** The color of the lamps' and ceiling lights' light. */
  tone: LightTone
  /** The side of the plan that faces north, which decides where the sun comes in from. */
  north: PlanSide
  /** Its ceiling's shape, mouldings, wainscoting and casings. */
  details: RoomDetails
  /** Its cabinets' fronts and handles, the hardware, the sink, tap and basin, and the tile pattern. */
  fittings: RoomFittings
  /** What the floor is made of within its type (one of FLOOR_MATERIALS), empty for any. */
  floorMaterial: string
  /** How shiny the painted walls are. */
  wallSheen: PaintSheen
}

/**
 * The parts of an L- or P-shaped object in cm, before turning (mirrors ItemPartsRequest): the run along its whole back,
 * the corner leg at its right end (or its left end, mirrored), and a P's chaise at the leg's front end (0 for an L).
 */
export type ItemParts = {
  /** How deep the back run is (front to back). */
  runDepth: number
  /** How wide the corner leg is (left to right). */
  legWidth: number
  /** How wide a P's chaise is, from the leg's side of the object. */
  chaiseWidth: number
  /** How deep a P's chaise is, from the object's front. */
  chaiseDepth: number
  /** Whether the leg (and a P's chaise) is at the back run's left end: the whole outline mirrored. Right when missing. */
  legLeft?: boolean
}

/** A corner of a built room's outline, in cm (mirrors OutlinePointRequest): across from the left, down from the top. */
export type OutlinePoint = {
  x: number
  y: number
}

/**
 * Where one object is in the 3D view sent for a photo (mirrors ItemBoxRequest): its position in `plan.items`, and its
 * box as shares of the picture (0 at the left and top).
 */
export type ItemBox = {
  item: number
  left: number
  top: number
  right: number
  bottom: number
  /** Most of the object is obscured by foreground furniture in this view. */
  occluded?: boolean
}

/** A room the user builds (mirrors the API's PlanResponse). Its sizes are in metres. */
export type Plan = {
  id: string
  name: string
  roomType: RoomType
  width: number
  length: number
  height: number
  wallColor: string
  floorColor: string
  /** What the floor is made of. */
  floorType: FloorType
  /** The number of the wall the 3D view and the photo look at; the camera stands across the room from it. */
  view: number
  /** Where the camera stands to look at the wall in view: across from its middle, or in a near corner. */
  corner: ViewCorner
  /** The plan's own design, which its photos' rooms go into; null until there is one. */
  designId?: string | null
  /** The walls' corners, clockwise from the top-left one at 0, 0, in cm; `width` and `length` are their extent. */
  outline: OutlinePoint[]
  aiMode: string
  items: PlanItem[]
  updatedAt: string
  /** How its walls and ceiling are finished and lit, and when its photo is taken. */
  finish: RoomFinish
  /** The uploaded room whose photo it was read from; null (or missing) for a room built from scratch. */
  fromRoomId?: string | null
  /** Where that photo was taken, in cm, for the `Spot` camera; null (or missing) when there is none. */
  cameraSpot?: OutlinePoint | null
}

/** A plan read from an uploaded room's photo, and what was left out (mirrors the API's PhotoPlanResponse). */
export type PhotoPlan = {
  plan: Plan
  /** The names of the objects seen in the photo that fit nowhere. */
  leftOut: string[]
}

/** One view of a built room to make a photo from: the wall it looks at and where the camera stands (mirrors the API's PlanShot). */
export type PlanShot = Pick<Plan, "view" | "corner">

/** A photo of a Generate run: where it goes, what it is, the run's seed, and the view of the run's first photo, its reference. */
export type RunPhoto = {
  /** The room of the run's earlier photos; missing for its first, which makes the room. */
  roomId?: string
  /** What the photo is: its view's name. */
  note: string
  /** The run's seed, the same for all its photos. */
  seed: number
  /** The view of the run's first photo, from which the others copy the objects; missing for the first. */
  reference?: PlanShot
  /** The run's look, the same for all its photos. */
  look: PhotoLook
}

/** An object the user can add, with its usual size and color (mirrors the API's CatalogObjectResponse). */
export type CatalogObject = {
  /** Style selected before placement. */
  style?: ObjectStyle | null
  key: string
  label: string
  shape: ItemShape
  width: number
  depth: number
  height: number
  color: string
  /** How high its bottom usually is above the floor (a window's sill; else 0). */
  elevation: number
  /** Its outline from above. */
  form: ItemForm
  /** Its variations (shapes and sizes), the first being the object itself; empty for an object the AI described. */
  variants: CatalogVariant[]
  /** Optional accessories for Add and Edit, including photo-only details. */
  decorations?: string[]
  /** Default subset used by furnished starter plans. */
  dressing: string[]
  /** What it is usually made of, to choose from; empty for an object the AI described. */
  materials: string[]
  /** The material it starts in; empty when it has none. */
  material: string
  /** Where a kitchen unit's worktop is (along a wall or on an island); missing or null for other objects. */
  worktop?: WorktopSpot | null
  /** The cropped image of an uploaded product, shown in lists in place of the color; missing for the room types' objects. */
  image?: string
  /** An uploaded product's category; missing for the room types' objects. */
  category?: string
  /** The id of the uploaded product it was made from; missing for the room types' objects. */
  productId?: string
  /** The id of an uploaded product the user shared, who may remove it; missing for the others. */
  uploadedId?: string
}

/** One variation of a catalog object, such as the L-shaped corner sofa, in the object's color (mirrors CatalogVariantResponse). */
export type CatalogVariant = {
  key: string
  /** What the choice is called, such as "L-shaped". */
  name: string
  /** The object's name in this variation, such as "L-shaped corner sofa". */
  label: string
  shape: ItemShape
  width: number
  depth: number
  height: number
  /** How high its bottom is above the floor (a window's sill; else 0). */
  elevation: number
  form: ItemForm
  /** Whether it reaches the ceiling (a column): added as tall as the room, whatever its height says. */
  toCeiling: boolean
  /** What this variation is usually made of, to choose from. */
  materials: string[]
  /** The material it starts in; empty when it has none. */
  material: string
}

/** What a new plan needs: its type, walls, colors and floor, and whether it starts with a suggested layout. */
export type NewPlan = Pick<Plan, "name" | "roomType" | "width" | "length" | "height" | "wallColor" | "floorColor" | "floorType"> & {
  /** Start with furniture, windows and a door sized for the room (the API's default), or empty. */
  furnish: boolean
  /** The design the room is started from (Add room on its page): its photos go into it. */
  designId?: string
  /** A tiled floor's own pattern, chosen with the floor; the room default when missing or null. */
  floorTiles?: TilePattern | null
  /** Without a design: the new design its photos go into, made with the first one (mirrors NewDesignRequest). */
  newDesign?: NewDesign
}

/** A new design a room is built for: made, with this name and description, when the room's first photo is made. */
export type NewDesign = { name: string; description: string }

/** Which design a new room's photos go into: one of the user's, or a new one. */
export type DesignChoice = { designId?: string; newDesign?: NewDesign }

/** A built room in the list of the user's rooms (mirrors the API's PlanSummaryResponse). */
export type PlanSummary = {
  id: string
  name: string
  roomType: RoomType
  /** In metres. */
  width: number
  length: number
  /** How many objects are placed in it. */
  items: number
  /** How many rooms hold its photos. */
  photos: number
  designId: string | null
  updatedAt: string
}
