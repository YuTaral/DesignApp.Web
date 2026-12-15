/** The API's enums, each mirrored by name (Domain or Application Constants), with their names as the user reads them. */

// Enums. Each mirrors the API enum of the same name (Domain or Application Constants) and is sent
// as its name in JSON; the type is derived from the values, so the two never drift apart.

/** Which AI reads photos and makes them: the free built-in fakes, or Claude and FLUX. */
export const AI_MODE = { Fake: "Fake", Real: "Real" } as const

export type AiMode = (typeof AI_MODE)[keyof typeof AI_MODE]

/** What a gallery entry is (Domain Constants.GalleryKind): a whole design or one room's photos. */
export const GALLERY_KIND = { Design: "Design", Room: "Room" } as const

export type GalleryKind = (typeof GALLERY_KIND)[keyof typeof GALLERY_KIND]

/** The orders the gallery lists in (Domain Constants.GallerySort), with how each is shown. */
export const GALLERY_SORT = { Newest: "Newest", Oldest: "Oldest", Title: "Title", MostLiked: "MostLiked" } as const

export type GallerySort = (typeof GALLERY_SORT)[keyof typeof GALLERY_SORT]

/** How each gallery order is shown to the user. */
export const GALLERY_SORT_NAMES: Record<GallerySort, string> = { Newest: "Newest first", Oldest: "Oldest first", Title: "Title, A to Z", MostLiked: "Most liked" }

/** What a user thinks of a gallery item (Domain Constants.Vote). */
export const VOTE = { None: "None", Like: "Like", Dislike: "Dislike" } as const

export type Vote = (typeof VOTE)[keyof typeof VOTE]

/** The kinds of room the builder makes (Domain Constants.RoomType), each with its own common objects. */
export const ROOM_TYPE = {
  LivingRoom: "LivingRoom", Bedroom: "Bedroom", Kitchen: "Kitchen", Bathroom: "Bathroom",
  DiningRoom: "DiningRoom", HomeOffice: "HomeOffice", KidsRoom: "KidsRoom", Hallway: "Hallway",
  Laundry: "Laundry", WalkInCloset: "WalkInCloset",
} as const

export type RoomType = (typeof ROOM_TYPE)[keyof typeof ROOM_TYPE]

/** How each room type is shown to the user. */
export const ROOM_TYPE_NAMES: Record<RoomType, string> = {
  LivingRoom: "Living room", Bedroom: "Bedroom", Kitchen: "Kitchen", Bathroom: "Bathroom",
  DiningRoom: "Dining room", HomeOffice: "Home office", KidsRoom: "Kids' room", Hallway: "Hallway",
  Laundry: "Laundry room", WalkInCloset: "Walk-in closet",
}

/** Each room type's colour, as an OKLCH hue in degrees: its labels and dots in the gallery, the lists and the floor. */
export const ROOM_TYPE_HUE: Record<RoomType, number> = {
  LivingRoom: 65, Bedroom: 295, Kitchen: 25, Bathroom: 235, DiningRoom: 150,
  HomeOffice: 265, KidsRoom: 350, Hallway: 100, Laundry: 185, WalkInCloset: 320,
}

/**
 * How a built room's object is drawn in 3D (Domain Constants.ItemShape). Windows and doors are in a wall; a Picture
 * (paintings, mirrors, a wall TV) and a WallBox (upper cabinets, shelves, a hood) hang on one. A FloorZone and a
 * WallZone are areas of the floor or a wall in their own material and color: surfaces, not furniture. The ceiling
 * lights (a pendant, spotlights, a chandelier, a flush ceiling lamp, a track) hang from the ceiling over the plan, their
 * height being how far down they reach.
 */
export const ITEM_SHAPE = {
  Box: "Box", Rounded: "Rounded", Cylinder: "Cylinder", Sofa: "Sofa", Bed: "Bed",
  Table: "Table", Chair: "Chair", Rug: "Rug", Plant: "Plant", Lamp: "Lamp",
  Window: "Window", Door: "Door", Picture: "Picture", WallBox: "WallBox",
  FloorZone: "FloorZone", WallZone: "WallZone",
  PendantLight: "PendantLight", Spotlight: "Spotlight", Chandelier: "Chandelier", CeilingLamp: "CeilingLamp", TrackLight: "TrackLight",
  Archway: "Archway", Niche: "Niche",
} as const

/** The ceiling lights the Ceiling tab adds, each its catalog object and its name there, in that order. */
export const CEILING_LIGHTS = [
  { shape: ITEM_SHAPE.PendantLight, key: "pendant-light", name: "Pendant" },
  { shape: ITEM_SHAPE.Spotlight, key: "spotlights", name: "Spotlights" },
  { shape: ITEM_SHAPE.Chandelier, key: "chandelier", name: "Chandelier" },
  { shape: ITEM_SHAPE.CeilingLamp, key: "ceiling-lamp", name: "Flush lamp" },
  { shape: ITEM_SHAPE.TrackLight, key: "track-light", name: "Track" },
] as const

/**
 * Areas of the floor or a wall in their own material and color. A new one starts in a material other than the room's,
 * so it shows at once.
 */
/** A floor or wall texture tile's side, in cm (`FLOOR_TILE_METRES`), for patterns drawn in plan centimetres. */
export const FLOOR_TILE_CM = 200

export const ZONE = {
  /** A new floor area's width and depth, in cm. */
  floorSize: 100,
  /** A new wall area's width, in cm (it starts as tall as the wall). */
  wallWidth: 100,
  /** How thin an area is, in cm (API: any side of an object is at least 1 cm). */
  thickness: 1,
  /** How far an area lies in front of its floor or wall in 3D, in metres: under rugs, windows, frames and skirting. */
  lift: 0.002,
  /** The names a new area gets. */
  labels: { floor: "floor area", wall: "wall area" },
  /** What a new floor area is made of: tiles, or wood on a tiled floor. */
  floor: { material: "Tiles", color: "#E8E4DC", otherMaterial: "Wood", otherColor: "#B8864B" },
  /** What a new wall area is made of: brick, or wood panelling on brick walls. */
  wall: { material: "Brick", color: "#B5543C", otherMaterial: "WoodPanelling", otherColor: "#B8864B" },
} as const

export type ItemShape = (typeof ITEM_SHAPE)[keyof typeof ITEM_SHAPE]

/**
 * A built room's object's outline seen from above (Domain Constants.ItemForm): a rectangle; an L, with a run along its
 * whole back and a leg running forward at its right end (before turning), both `BUILDER.legShare` of its smaller side
 * deep; a P, an L whose leg widens at its front end into a chaise `BUILDER.chaiseShare` times as wide as the runs are
 * deep (corner sofas); or an ellipse (round when its width and depth are equal). A window may be arched (a round top),
 * and a box may be a shower's glass: a screen along part of its front, or a cubicle with glass on its front and right. A
 * chair may be a swivel office chair: a five-star base on wheels, a gas column, a tall back and armrests.
 */
/**
 * The steps of Build a room after its two ways to start, in the address (`/build?step=design`) so the browser's Back
 * goes back a step: the design, walls, floor, or a photo to read. None is the start, choosing a way.
 */
export const BUILD_STEP = { Design: "design", Walls: "walls", Floor: "floor", Photo: "photo" } as const

export type BuildStep = (typeof BUILD_STEP)[keyof typeof BUILD_STEP]

/** What the Builder builds, in its address (`/build?kind=floor`): one room, or a floor that rooms are arranged on. */
export const BUILD_KIND = { Room: "room", Floor: "floor" } as const

export type BuildKind = (typeof BUILD_KIND)[keyof typeof BUILD_KIND]

/** Automatic starts with room dimensions and opens the photo style picker. */
export const LAYOUT = { Empty: "empty", Suggested: "suggested", Automatic: "automatic" } as const
export type LayoutMode = (typeof LAYOUT)[keyof typeof LAYOUT]

/**
 * How Build a room moves between its steps (see index.css): the next step slides in from the right, Back slides the
 * earlier one in from the left, and the last step dives into the floor plan, the room's outline growing into it.
 */
export const BUILD_MOTION = { Forward: "forward", Back: "back", Enter: "enter" } as const

export type BuildMotion = (typeof BUILD_MOTION)[keyof typeof BUILD_MOTION]

/** Which end of an L- or P-shaped object's back run its corner leg is at (ItemPartsRequest.LegLeft). */
export const LEG_SIDE = { Left: "Left", Right: "Right" } as const

export type LegSide = (typeof LEG_SIDE)[keyof typeof LEG_SIDE]

export const ITEM_FORM = {
  Standard: "Standard",
  LShaped: "LShaped",
  PShaped: "PShaped",
  Round: "Round",
  Arched: "Arched",
  GlassScreen: "GlassScreen",
  GlassCubicle: "GlassCubicle",
  Swivel: "Swivel",
  Rectangular: "Rectangular",
  Square: "Square",
  Circular: "Circular",
  Oval: "Oval",
  Hexagonal: "Hexagonal",
  Octagonal: "Octagonal",
} as const

export type ItemForm = (typeof ITEM_FORM)[keyof typeof ITEM_FORM]

/**
 * The sides of a built room's floor plan seen from above (Domain Constants.PlanWall): Back at the top, Front at the
 * bottom. Walls are numbered (see `features/builder/room-outline.ts`); each faces from one side, and a rectangle's walls
 * 0 to 3 are its back, right, front and left walls.
 */
export const PLAN_SIDE = { Back: "Back", Right: "Right", Front: "Front", Left: "Left" } as const

export type PlanSide = (typeof PLAN_SIDE)[keyof typeof PLAN_SIDE]

/** The sides' wall names as the user reads them. */
export const PLAN_SIDE_NAMES: Record<PlanSide, string> = { Back: "Back wall", Right: "Right wall", Front: "Front wall", Left: "Left wall" }

/**
 * Where the 3D view's camera stands to look at the wall in view (Domain Constants.ViewCorner): straight across from its
 * middle, in the near left or right corner, turned to look diagonally across the room, or at the plan's camera spot
 * (where the photo it was read from was taken), turned towards the wall's middle.
 */
export const VIEW_CORNER = { None: "None", Left: "Left", Right: "Right", Spot: "Spot" } as const

export type ViewCorner = (typeof VIEW_CORNER)[keyof typeof VIEW_CORNER]

/** Where the camera stands, as the user reads it. */
export const VIEW_CORNER_NAMES: Record<ViewCorner, string> = { None: "Middle", Left: "Left corner", Right: "Right corner", Spot: "Photo's spot" }

/** The interior style a built room's photo is made in (Domain Constants.PhotoStyle): materials and finishes, not layout. */
export const PHOTO_STYLE = {
  AsBuilt: "AsBuilt", Modern: "Modern", Scandinavian: "Scandinavian", Boho: "Boho", Industrial: "Industrial", Japandi: "Japandi",
  MidCentury: "MidCentury", Farmhouse: "Farmhouse", Coastal: "Coastal", Minimalist: "Minimalist", Traditional: "Traditional", ArtDeco: "ArtDeco",
} as const

export type PhotoStyle = (typeof PHOTO_STYLE)[keyof typeof PHOTO_STYLE]

/**
 * How a built room's photo looks (Domain Constants.PhotoLook): Exact keeps the 3D view's look, its colors brought back
 * to the plan; Realistic is a real photograph, the 3D view sent as a flat sketch for the layout only, a run's views and
 * its 360° view copying every object from its first view.
 */
export const PHOTO_LOOK = { Exact: "Exact", Realistic: "Realistic", Render: "Render", Automatic: "Automatic" } as const

export type PhotoLook = (typeof PHOTO_LOOK)[keyof typeof PHOTO_LOOK]

/** The photo looks' names and what each gives, as the user reads them. */
export const PHOTO_LOOK_NAMES: Record<PhotoLook, { name: string; gives: string }> = {
  Exact: { name: "Exact layout", gives: "AI photo guided by the colors and layout of your 3D view" },
  Realistic: { name: "Realistic photo", gives: "AI photo with realistic lighting and materials" },
  Automatic: { name: "Automatic", gives: "Designs the room from its type, style and palette" },
  Render: { name: "1:1 Render", gives: "Saves the 3D view with its exact camera, layout, and proportions" },
}

/** The photo styles' names and what each looks like, as the user reads them. */
export const PHOTO_STYLE_NAMES: Record<PhotoStyle, { name: string; looks: string }> = {
  AsBuilt: { name: "As planned", looks: "The materials your objects' names and colors suggest" },
  Modern: { name: "Modern", looks: "Handleless fronts, sleek lacquer, thin metal legs" },
  Scandinavian: { name: "Scandinavian", looks: "Rounded edges, wooden legs and knobs, wool, linen" },
  Boho: { name: "Boho", looks: "Rattan and cane panels, woven textures, fringes" },
  Industrial: { name: "Industrial", looks: "Steel frames, rivets, leather, reclaimed wood" },
  Japandi: { name: "Japandi", looks: "Low profiles, wooden slats, paper and linen" },
  MidCentury: { name: "Mid-century", looks: "Tapered splayed legs, rounded corners, finger pulls" },
  Farmhouse: { name: "Farmhouse", looks: "Shaker fronts, cup pulls, wrought iron, turned legs" },
  Coastal: { name: "Coastal", looks: "Rope and rattan, louvred fronts, weathered wood" },
  Minimalist: { name: "Minimalist", looks: "Flat handleless fronts, hidden legs, nothing extra" },
  Traditional: { name: "Traditional", looks: "Raised panels, carved trims, turned legs, tufting" },
  ArtDeco: { name: "Art deco", looks: "Fluted panels, geometric inlays, metal trims, velvet" },
}

/** What a built room's floor is made of (Domain Constants.FloorType). */
export const FLOOR_TYPE = {
  Wood: "Wood", Parquet: "Parquet", Tiles: "Tiles", Stone: "Stone", Concrete: "Concrete", Carpet: "Carpet", Vinyl: "Vinyl",
} as const

export type FloorType = (typeof FLOOR_TYPE)[keyof typeof FLOOR_TYPE]

/** The floor types' names as the user reads them. */
export const FLOOR_TYPE_NAMES: Record<FloorType, string> = {
  Wood: "Wooden planks", Parquet: "Parquet", Tiles: "Tiles", Stone: "Stone", Concrete: "Concrete", Carpet: "Carpet", Vinyl: "Vinyl",
}

/** What covers the wall behind a kitchen worktop (Domain Constants.BacksplashKind). */
export const BACKSPLASH = { None: "None", Upstand: "Upstand", WorktopUp: "WorktopUp", Tiles: "Tiles", Glass: "Glass" } as const

export type Backsplash = (typeof BACKSPLASH)[keyof typeof BACKSPLASH]

/** The backsplashes' names as the user reads them. */
export const BACKSPLASH_NAMES: Record<Backsplash, string> = {
  None: "None", Upstand: "Upstand", WorktopUp: "Worktop up the wall", Tiles: "Tiles", Glass: "Glass",
}

/** Where a catalog object's worktop is (Domain Constants.WorktopSpot): along a wall, or on an island. */
export const WORKTOP_SPOT = { Wall: "Wall", Island: "Island" } as const

export type WorktopSpot = (typeof WORKTOP_SPOT)[keyof typeof WORKTOP_SPOT]

/**
 * A kitchen unit's worktop: what it is made of, the colors offered for it and for a tiled or glass backsplash, and what a
 * new one starts as (the API's StarterLayout: white quartz with an upstand).
 */
export const WORKTOP = {
  materials: ["quartz", "Carrara marble", "Calacatta marble", "bold-veined marble", "granite", "soapstone", "terrazzo", "oak", "walnut", "laminate", "concrete", "stainless steel"],
  colors: [
    "#FFFFFF", "#F2F0EB", "#E8DCC8", "#D8C3A5", "#C8C8C8", "#8A8580", "#3A3A3A", "#1E1E1E",
    "#B8864B", "#8B5A2B", "#5C3A21", "#A8A29A", "#9C9A96", "#B0B4B8", "#4A6274", "#2E4057",
  ],
  backsplashColors: [
    "#FFFFFF", "#F4F1EA", "#E8DCC8", "#C8C8C8", "#8A8580", "#3A3A3A", "#A8B89A", "#4F6B3A",
    "#9DB4C0", "#4A6274", "#2E4057", "#B5543C", "#C0603A", "#E3B23C", "#E9CFC7", "#1E1E1E",
  ],
  start: { material: "quartz", color: "#F2F0EB", backsplash: BACKSPLASH.Upstand, backsplashColor: "#F2F0EB" },
  /** The color tiles or glass start in when they would match the worktop (and look like it). */
  ownStart: "#C8C8C8",
} as const

/** What stands on the floor in a fitted kitchen's module (Domain Constants.KitchenLower). */
export const KITCHEN_LOWER = {
  Cabinet: "Cabinet", Drawers: "Drawers", Sink: "Sink", Hob: "Hob", Oven: "Oven", Dishwasher: "Dishwasher", UnderFridge: "UnderFridge",
  OpenShelves: "OpenShelves", TallCabinet: "TallCabinet", Pantry: "Pantry", TallFridge: "TallFridge", OvenTower: "OvenTower", DoubleOvenTower: "DoubleOvenTower",
} as const

export type KitchenLower = (typeof KITCHEN_LOWER)[keyof typeof KITCHEN_LOWER]

/** The floor modules' names as the user reads them, base units first and tall ones after. */
export const KITCHEN_LOWER_NAMES: Record<KitchenLower, string> = {
  Cabinet: "Base cabinet", Drawers: "Drawers", Sink: "Sink unit", Hob: "Hob unit", Oven: "Built-in oven", Dishwasher: "Dishwasher",
  UnderFridge: "Under-counter fridge", OpenShelves: "Open shelves", TallCabinet: "Tall cabinet", Pantry: "Pantry", TallFridge: "Tall fridge freezer",
  OvenTower: "Oven + microwave tower", DoubleOvenTower: "Double oven tower",
}

/** What sits between the worktop and the wall cabinets (Domain Constants.KitchenMiddle). */
export const KITCHEN_MIDDLE = { None: "None", Microwave: "Microwave", CoffeeMachine: "CoffeeMachine", Rail: "Rail" } as const

export type KitchenMiddle = (typeof KITCHEN_MIDDLE)[keyof typeof KITCHEN_MIDDLE]

/** The middle choices' names as the user reads them. */
export const KITCHEN_MIDDLE_NAMES: Record<KitchenMiddle, string> = { None: "Nothing", Microwave: "Microwave", CoffeeMachine: "Coffee machine", Rail: "Rail with hooks" }

/** What hangs on the wall above a module (Domain Constants.KitchenUpper). */
export const KITCHEN_UPPER = { None: "None", Cabinet: "Cabinet", GlassCabinet: "GlassCabinet", OpenShelves: "OpenShelves", Hood: "Hood" } as const

export type KitchenUpper = (typeof KITCHEN_UPPER)[keyof typeof KITCHEN_UPPER]

/** The wall choices' names as the user reads them. */
export const KITCHEN_UPPER_NAMES: Record<KitchenUpper, string> = { None: "Nothing", Cabinet: "Wall cabinet", GlassCabinet: "Glass-front cabinet", OpenShelves: "Open shelves", Hood: "Cooker hood" }

/** How far a fitted kitchen's backsplash climbs the wall (Domain Constants.KitchenPanel). */
export const KITCHEN_PANEL = { Standard: "Standard", ToWallCabinets: "ToWallCabinets", ToTop: "ToTop" } as const

export type KitchenPanel = (typeof KITCHEN_PANEL)[keyof typeof KITCHEN_PANEL]

/** The backsplash heights' names as the user reads them. */
export const KITCHEN_PANEL_NAMES: Record<KitchenPanel, string> = { Standard: "A hand above the worktop", ToWallCabinets: "Up to the wall cabinets", ToTop: "The whole wall" }

/**
 * The fitted kitchen: its catalog object, the limits the API checks (modules, widths), a new module's width, the tall
 * modules (floor to top, nothing above them), the starting layouts by run length, and its model's metres: the base units'
 * height (with the worktop), where the wall cabinets start and how far they stand from the wall, how far below the
 * top they end, the depth of a middle item, and the gap between two wall rows, the lowest a row may be, and the share of the space the first of two rows takes.
 */
export const KITCHEN = {
  catalogKey: "fitted-kitchen",
  maxModules: 16,
  minModule: 15,
  maxModule: 200,
  newModule: 60,
  minRow: 20,
  maxRow: 120,
  tall: ["TallCabinet", "Pantry", "TallFridge", "OvenTower", "DoubleOvenTower"] as readonly KitchenLower[],
  starts: [
    { upTo: 240, modules: [["Cabinet", "Cabinet"], ["Sink", "Cabinet"], ["Hob", "Hood"]] },
    {
      upTo: 360,
      modules: [["TallFridge", "None"], ["Drawers", "Cabinet"], ["Sink", "Cabinet"], ["Dishwasher", "Cabinet"], ["Hob", "Hood"]],
    },
    {
      upTo: Infinity,
      modules: [["TallFridge", "None"], ["OvenTower", "None"], ["Drawers", "Cabinet"], ["Sink", "Cabinet"], ["Dishwasher", "Cabinet"], ["Hob", "Hood"], ["Cabinet", "Cabinet"]],
    },
  ] as readonly { upTo: number; modules: readonly (readonly [KitchenLower, KitchenUpper])[] }[],
  scene: { base: 0.9, upperBottom: 1.45, upperGap: 0.05, upperDepth: 0.35, hoodDepth: 0.5, middleDepth: 0.35, shelves: 3, minUpper: 0.2, rowGap: 0.02, minRow: 0.15, firstShare: 0.6 },
} as const

/** What a window is dressed with (Domain Constants.CoveringKind). */
export const COVERING_KIND = {
  Sheers: "Sheers", Curtains: "Curtains", SheersAndCurtains: "SheersAndCurtains", RollerBlind: "RollerBlind", RomanBlind: "RomanBlind",
  VenetianBlind: "VenetianBlind", VerticalBlinds: "VerticalBlinds",
} as const

export type CoveringKind = (typeof COVERING_KIND)[keyof typeof COVERING_KIND]

/** The coverings' names as the user reads them. */
export const COVERING_KIND_NAMES: Record<CoveringKind, string> = {
  Sheers: "Sheers", Curtains: "Curtains", SheersAndCurtains: "Sheers + curtains", RollerBlind: "Roller blind", RomanBlind: "Roman blind",
  VenetianBlind: "Venetian blind", VerticalBlinds: "Vertical blinds",
}

/** The heading that attaches curtains to a rod or track (Domain Constants.CurtainStyle). */
export const CURTAIN_STYLE = {
  RodPocket: "RodPocket", Eyelet: "Eyelet", PinchPleat: "PinchPleat", Wave: "Wave", TabTop: "TabTop", PencilPleat: "PencilPleat",
} as const

export type CurtainStyle = (typeof CURTAIN_STYLE)[keyof typeof CURTAIN_STYLE]

/** Curtain heading labels shown in the window editor and summary. */
export const CURTAIN_STYLE_NAMES: Record<CurtainStyle, string> = {
  RodPocket: "Rod pocket", Eyelet: "Eyelet", PinchPleat: "Pinch pleat", Wave: "Wave track", TabTop: "Tab top", PencilPleat: "Pencil pleat",
}

/** How far a window's curtains hang (Domain Constants.CurtainLength). */
export const CURTAIN_LENGTH = { Sill: "Sill", Floor: "Floor" } as const

export type CurtainLength = (typeof CURTAIN_LENGTH)[keyof typeof CURTAIN_LENGTH]

/** The curtain lengths' names as the user reads them. */
export const CURTAIN_LENGTH_NAMES: Record<CurtainLength, string> = { Sill: "To the sill", Floor: "To the floor" }

/**
 * A window's curtains and blinds: what each kind is made of (the first is a new one's), the colors offered, and what a
 * new one starts as.
 */
export const COVERING = {
  curtainFabrics: ["linen", "cotton", "velvet", "wool", "voile"],
  blindFabrics: ["fabric", "linen", "wood", "bamboo", "aluminium"],
  colors: [
    "#FFFFFF", "#F4F1EA", "#E8DCC8", "#D8C3A5", "#C8C8C8", "#8A8580", "#3A3A3A", "#1E1E1E",
    "#A8B89A", "#7D8B6A", "#9DB4C0", "#4A6274", "#2E4057", "#E9CFC7", "#B5543C", "#C9A44C",
  ],
  start: { color: "#F4F1EA", length: CURTAIN_LENGTH.Floor },
} as const

/** What a built room's walls are finished in (Domain Constants.WallFinish). */
export const WALL_FINISH = {
  Paint: "Paint", Wallpaper: "Wallpaper", Plaster: "Plaster", Brick: "Brick", WoodPanelling: "WoodPanelling", Tiles: "Tiles", Concrete: "Concrete",
} as const

export type WallFinish = (typeof WALL_FINISH)[keyof typeof WALL_FINISH]

/** The wall finishes' names as the user reads them. */
export const WALL_FINISH_NAMES: Record<WallFinish, string> = {
  Paint: "Paint", Wallpaper: "Wallpaper", Plaster: "Limewash", Brick: "Brick", WoodPanelling: "Wood panels", Tiles: "Tiles", Concrete: "Concrete",
}

/** The color of a built room's lamps' and ceiling lights' light (Domain Constants.LightTone). */
export const LIGHT_TONE = { Warm: "Warm", Neutral: "Neutral", Cool: "Cool" } as const

export type LightTone = (typeof LIGHT_TONE)[keyof typeof LIGHT_TONE]

/** The light colors' names and what each looks like, as the user reads them. */
export const LIGHT_TONE_NAMES: Record<LightTone, { name: string; looks: string }> = {
  Warm: { name: "Warm", looks: "Warm white, cosy (2700 K)" },
  Neutral: { name: "Neutral", looks: "Neutral white (4000 K)" },
  Cool: { name: "Cool", looks: "Cool, daylight white (5500 K)" },
}

/** How a built room's ceiling is shaped (Domain Constants.CeilingStyle). */
export const CEILING_STYLE = { Flat: "Flat", Beams: "Beams", Coffered: "Coffered", Tray: "Tray" } as const

export type CeilingStyle = (typeof CEILING_STYLE)[keyof typeof CEILING_STYLE]

/** The ceiling styles' names and what each looks like, as the user reads them. */
export const CEILING_STYLE_NAMES: Record<CeilingStyle, { name: string; looks: string }> = {
  Flat: { name: "Flat", looks: "A plain, flat ceiling" },
  Beams: { name: "Beams", looks: "Exposed wooden beams across the room" },
  Coffered: { name: "Coffered", looks: "A grid of recessed square panels" },
  Tray: { name: "Tray", looks: "A raised middle with a lower border around the walls" },
}

/** The mouldings run along a built room's walls, in the trim color (Domain Constants.Moulding), in their order. */
export const MOULDING = { Crown: "Crown", PictureRail: "PictureRail", DadoRail: "DadoRail" } as const

export type Moulding = (typeof MOULDING)[keyof typeof MOULDING]

/** The mouldings' names and where each runs. */
export const MOULDING_NAMES: Record<Moulding, { name: string; looks: string }> = {
  Crown: { name: "Crown", looks: "Crown moulding where the walls meet the ceiling" },
  PictureRail: { name: "Picture rail", looks: "A rail a little below the ceiling" },
  DadoRail: { name: "Dado rail", looks: "A rail at hip height" },
}

/** The panelling on the lower part of a built room's walls (Domain Constants.Wainscot). */
export const WAINSCOT = { None: "None", RaisedPanels: "RaisedPanels", Beadboard: "Beadboard", ShakerPanels: "ShakerPanels" } as const

export type Wainscot = (typeof WAINSCOT)[keyof typeof WAINSCOT]

/** The wainscoting's names and what each looks like. */
export const WAINSCOT_NAMES: Record<Wainscot, { name: string; looks: string }> = {
  None: { name: "None", looks: "No panelling" },
  RaisedPanels: { name: "Raised panels", looks: "Classic raised panels" },
  Beadboard: { name: "Beadboard", looks: "Narrow vertical boards" },
  ShakerPanels: { name: "Shaker", looks: "Flat panels in plain square frames" },
}

/** A built room's cabinet door style (Domain Constants.CabinetFronts). */
export const CABINET_FRONTS = { Slab: "Slab", Shaker: "Shaker", Fluted: "Fluted" } as const

export type CabinetFronts = (typeof CABINET_FRONTS)[keyof typeof CABINET_FRONTS]

/** The cabinet fronts' names and what each looks like. */
export const CABINET_FRONTS_NAMES: Record<CabinetFronts, { name: string; looks: string }> = {
  Slab: { name: "Slab", looks: "Flat, plain doors" },
  Shaker: { name: "Shaker", looks: "A recessed middle in a square frame" },
  Fluted: { name: "Fluted", looks: "Fine vertical reeds" },
}

/** The handles on a built room's cabinets (Domain Constants.HandleStyle). */
export const HANDLE_STYLE = { Bar: "Bar", Knob: "Knob", CupPull: "CupPull", EdgePull: "EdgePull", Handleless: "Handleless" } as const

export type HandleStyle = (typeof HANDLE_STYLE)[keyof typeof HANDLE_STYLE]

/** The handles' names and what each looks like. */
export const HANDLE_STYLE_NAMES: Record<HandleStyle, { name: string; looks: string }> = {
  Bar: { name: "Bar", looks: "Slim bar handles" },
  Knob: { name: "Knob", looks: "Round knobs" },
  CupPull: { name: "Cup pull", looks: "Cup pulls" },
  EdgePull: { name: "Edge pull", looks: "A thin pull along the top edge" },
  Handleless: { name: "Handleless", looks: "Push-to-open doors with a groove" },
}

/** The metal finish of a built room's handles, taps and fittings (Domain Constants.Hardware). */
export const HARDWARE = { BrushedBrass: "BrushedBrass", MatteBlack: "MatteBlack", Chrome: "Chrome", BrushedSteel: "BrushedSteel" } as const

export type Hardware = (typeof HARDWARE)[keyof typeof HARDWARE]

/** The hardware finishes' names and their color in the 3D view and the Wall tab. */
export const HARDWARE_NAMES: Record<Hardware, { name: string; color: string }> = {
  BrushedBrass: { name: "Brass", color: "#B08D57" },
  MatteBlack: { name: "Black", color: "#2A2A2A" },
  Chrome: { name: "Chrome", color: "#C9CCD1" },
  BrushedSteel: { name: "Steel", color: "#A3A6A8" },
}

/** A built kitchen's sink (Domain Constants.KitchenSink). */
export const KITCHEN_SINK = { Undermount: "Undermount", Farmhouse: "Farmhouse", Inset: "Inset" } as const

export type KitchenSink = (typeof KITCHEN_SINK)[keyof typeof KITCHEN_SINK]

/** The sinks' names and what each looks like. */
export const KITCHEN_SINK_NAMES: Record<KitchenSink, { name: string; looks: string }> = {
  Undermount: { name: "Undermount", looks: "Mounted under the worktop" },
  Farmhouse: { name: "Farmhouse", looks: "A deep sink with an apron front" },
  Inset: { name: "Inset", looks: "Dropped in, its rim on the worktop" },
}

/** A built kitchen's tap (Domain Constants.KitchenTap). */
export const KITCHEN_TAP = { Gooseneck: "Gooseneck", Bridge: "Bridge", PullDown: "PullDown" } as const

export type KitchenTap = (typeof KITCHEN_TAP)[keyof typeof KITCHEN_TAP]

/** The taps' names and what each looks like. */
export const KITCHEN_TAP_NAMES: Record<KitchenTap, { name: string; looks: string }> = {
  Gooseneck: { name: "Gooseneck", looks: "A tall arched spout" },
  Bridge: { name: "Bridge", looks: "A traditional tap with two handles" },
  PullDown: { name: "Pull-down", looks: "A pull-down spray head" },
}

/** A built bathroom vanity's basin (Domain Constants.Basin). */
export const BASIN = { Integrated: "Integrated", Undermount: "Undermount", Vessel: "Vessel" } as const

export type Basin = (typeof BASIN)[keyof typeof BASIN]

/** The basins' names and what each looks like. */
export const BASIN_NAMES: Record<Basin, { name: string; looks: string }> = {
  Integrated: { name: "Integrated", looks: "Moulded into the vanity top" },
  Undermount: { name: "Undermount", looks: "Mounted under the vanity top" },
  Vessel: { name: "Vessel", looks: "A bowl sitting on the vanity top" },
}

/** How a built room's tiles are laid (Domain Constants.TilePattern). */
export const TILE_PATTERN = {
  Grid: "Grid", Subway: "Subway", Herringbone: "Herringbone", VerticalStack: "VerticalStack", LargeFormat: "LargeFormat",
  Hexagon: "Hexagon", Diamond: "Diamond", Octagon: "Octagon",
} as const

export type TilePattern = (typeof TILE_PATTERN)[keyof typeof TILE_PATTERN]

/** The tile patterns' names and what each looks like. */
export const TILE_PATTERN_NAMES: Record<TilePattern, { name: string; looks: string }> = {
  Grid: { name: "Grid", looks: "Square tiles in a straight grid" },
  Subway: { name: "Subway", looks: "Subway tiles in a brick bond" },
  Herringbone: { name: "Herringbone", looks: "Herringbone" },
  VerticalStack: { name: "Vertical", looks: "Long tiles stacked vertically" },
  LargeFormat: { name: "Large", looks: "Large-format rectangular tiles" },
  Hexagon: { name: "Hexagon", looks: "Six-sided tiles in a honeycomb" },
  Diamond: { name: "Diamond", looks: "Square tiles rotated diagonally" },
  Octagon: { name: "Octagon & dot", looks: "Eight-sided tiles with small square inserts" },
}

/** How shiny an object is (Domain Constants.Sheen). */
export const SHEEN = { Matte: "Matte", Satin: "Satin", Gloss: "Gloss" } as const

export type Sheen = (typeof SHEEN)[keyof typeof SHEEN]

/** The sheens' names. */
export const SHEEN_NAMES: Record<Sheen, string> = { Matte: "Matte", Satin: "Satin", Gloss: "Gloss" }

/** How shiny a built room's painted walls are (Domain Constants.PaintSheen). */
export const PAINT_SHEEN = { Matte: "Matte", Eggshell: "Eggshell", Satin: "Satin", Gloss: "Gloss" } as const

export type PaintSheen = (typeof PAINT_SHEEN)[keyof typeof PAINT_SHEEN]

/** The paint sheens' names. */
export const PAINT_SHEEN_NAMES: Record<PaintSheen, string> = { Matte: "Matte", Eggshell: "Eggshell", Satin: "Satin", Gloss: "Gloss" }

/** What a floor of each type can be made of, as the API's Domain Constants.Plans.FloorMaterials (empty for any). */
export const FLOOR_MATERIALS: Record<FloorType, string[]> = {
  Wood: ["oak", "white oak", "walnut", "ash", "maple", "teak", "reclaimed pine"],
  Parquet: ["oak", "smoked oak", "walnut"],
  Tiles: ["porcelain", "ceramic", "zellige", "terracotta", "encaustic cement"],
  Stone: ["Carrara marble", "Calacatta marble", "travertine", "limestone", "slate", "terrazzo", "granite"],
  Concrete: ["polished concrete", "microcement", "raw concrete"],
  Carpet: ["wool", "sisal", "jute", "nylon"],
  Vinyl: ["wood-look", "stone-look"],
}

/**
 * The natural colors of materials whose names imply one (wood species, stones, metals, leathers, natural fibres), which
 * picking the material suggests; fabrics, lacquers and paints come in any color and aren't here.
 */
export const MATERIAL_COLORS: Record<string, string> = {
  oak: "#B8864B", "white oak": "#D8C3A5", "smoked oak": "#6B4A2E", walnut: "#5C4033", ash: "#D9C7A7", maple: "#E3C79A", teak: "#A0703C",
  cherry: "#8E4A32", pine: "#D6B77F", "reclaimed pine": "#B08A5B", "oak veneer": "#B8864B", "walnut veneer": "#5C4033", "fluted oak": "#B8864B",
  "Carrara marble": "#EEEDEA", "Calacatta marble": "#F2EFE8", "Nero Marquina marble": "#1F1F1F", "white marble": "#EEEDEA", marble: "#EEEDEA",
  travertine: "#D9C9AE", limestone: "#DCD3C2", slate: "#4A4F54", terrazzo: "#E4DED4", granite: "#6B6B6B", soapstone: "#5D6366",
  "brushed brass": "#B08D57", "polished brass": "#C9A44C", brass: "#B08D57", copper: "#B87333", chrome: "#C9CCD1", "blackened steel": "#2E2E2E",
  "brushed steel": "#A3A6A8", "stainless steel": "#B9BCBE", "cognac leather": "#9A5B2C", terracotta: "#C66B3D", rattan: "#C9A66B", cane: "#D2B48C",
  jute: "#C8AD7F", sisal: "#C9B48A", "polished concrete": "#A9A7A2", microcement: "#BDB8B0", "raw concrete": "#9A9893", concrete: "#A9A7A2",
}

/**
 * The fine textures an object's material lays over its color in 3D: wood grain, leather's fine grain, a fabric weave,
 * bouclé's loops, rattan's coarse weave, marble's veins and a stone's speckle.
 */
export type SurfaceTexture = "grain" | "grain-fine" | "weave" | "loops" | "rattan" | "veins" | "bold-veins" | "speckle"

/** The trim around a built room's doors, windows and archways (Domain Constants.Casing). */
export const CASING = { Plain: "Plain", Simple: "Simple", Wide: "Wide", Ornate: "Ornate" } as const

export type Casing = (typeof CASING)[keyof typeof CASING]

/** The casings' names and what each looks like. */
export const CASING_NAMES: Record<Casing, { name: string; looks: string }> = {
  Plain: { name: "Plain", looks: "No casing: a plain plastered reveal" },
  Simple: { name: "Simple", looks: "A slim, simple casing" },
  Wide: { name: "Wide", looks: "A wide, flat casing" },
  Ornate: { name: "Ornate", looks: "A classic stepped casing with a head cap" },
}

/** The sides of the plan, as where north is: the plan's top, right, bottom or left (the Domain's PlanWall). */
export const NORTH_NAMES: Record<PlanSide, string> = { Back: "Top", Right: "Right", Front: "Bottom", Left: "Left" }

/** When a built room's photo is taken, which sets its light and mood (Domain Constants.TimeOfDay). */
export const TIME_OF_DAY = { Morning: "Morning", Midday: "Midday", GoldenHour: "GoldenHour", Evening: "Evening" } as const

export type TimeOfDay = (typeof TIME_OF_DAY)[keyof typeof TIME_OF_DAY]

/** The times of day's names and what each looks like, as the user reads them. */
export const TIME_OF_DAY_NAMES: Record<TimeOfDay, { name: string; looks: string }> = {
  Morning: { name: "Morning", looks: "Soft, cool daylight" },
  Midday: { name: "Midday", looks: "Bright, even daylight" },
  GoldenHour: { name: "Golden hour", looks: "Warm, low sun and long shadows" },
  Evening: { name: "Evening", looks: "Dark outside: the lights that are on light the room" },
}
