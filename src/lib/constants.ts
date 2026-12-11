/**
 * The web app's fixed values: API paths, routes, cache and storage keys, limits, timings, the API's
 * enums and the messages it shows. Add new values here first, then use them; never inline them in components.
 * Values that mirror the API say which API constant they follow.
 */

/** API paths. The Vite dev server forwards /api to the API. */
export const API = {
  account: "/api/account",
  signUp: "/api/account/sign-up",
  signIn: "/api/account/sign-in",
  signOut: "/api/account/sign-out",
  accountOptions: "/api/account/options",
  googleSignIn: "/api/account/google",
  forgotPassword: "/api/account/forgot-password",
  resetPassword: "/api/account/reset-password",
  ai: "/api/ai",
  designs: "/api/designs",
  design: (id: string) => `/api/designs/${id}`,
  designRooms: (designId: string) => `/api/designs/${designId}/rooms`,
  designRoom: (designId: string, roomId: string) => `/api/designs/${designId}/rooms/${roomId}`,
  rooms: "/api/rooms",
  room: (id: string) => `/api/rooms/${id}`,
  roomTakes: (id: string) => `/api/rooms/${id}/takes`,
  roomTakeChange: (id: string, takeId: string) => `/api/rooms/${id}/takes/${takeId}/change`,
  roomTakeChoice: (id: string, takeId: string) => `/api/rooms/${id}/takes/${takeId}/choose`,
  roomTake: (id: string, takeId: string) => `/api/rooms/${id}/takes/${takeId}`,
  roomPlanDesign: (id: string) => `/api/rooms/${id}/plan-design`,
  /** Reads an uploaded room's photo into a new room plan. */
  roomPlan: (id: string) => `/api/rooms/${id}/plan`,
  palettes: "/api/palettes",
  builderCatalog: (roomType: string) => `/api/builder/catalog/${roomType}`,
  plans: "/api/plans",
  plan: (id: string) => `/api/plans/${id}`,
  planDescribe: (id: string) => `/api/plans/${id}/describe`,
  /** The products users shared from their photos. */
  products: "/api/products",
  product: (id: string) => `/api/products/${id}`,
  planGenerate: (id: string) => `/api/plans/${id}/generate`,
  /** A plan's 360° photo, made as a new room. */
  planPanorama: (id: string) => `/api/plans/${id}/panorama`,
  /** A view of a room's 360° photo, saved as one of its photos. */
  roomPanoramaViews: (id: string) => `/api/rooms/${id}/panorama/views`,
  library: "/api/library",
  libraryLayoutPlan: (designId: string, roomId: string, layoutId: string) => `/api/library/${designId}/${roomId}/${layoutId}/plan`,
} as const

/** The upload form's field names. */
export const UPLOAD_FIELDS = { photo: "photo", ai: "ai" } as const

/** HTTP statuses the app reacts to. */
export const HTTP_STATUS = {
  network: 0,
  created: 201,
  noContent: 204,
  notFound: 404,
  tooLarge: 413,
  tooManyRequests: 429,
  serverError: 500,
  badGateway: 502,
  unavailable: 503,
  gatewayTimeout: 504,
} as const

/** Google's sign-in library, which opens its account window. Loaded only on the sign-in and sign-up pages. */
export const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client"

/** The app's pages. */
export const ROUTES = {
  home: "/",
  room: "/rooms/$roomId",
  photos: "/rooms/$roomId/photos",
  designs: "/designs",
  design: "/designs/$designId",
  library: "/library",
  build: "/build",
  plan: "/build/$planId",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  signIn: "/sign-in",
  signUp: "/sign-up",
} as const

/** Page addresses with their ids filled in, for redirects back after sign-in. */
export const PATHS = {
  design: (id: string) => `/designs/${id}`,
} as const

/** TanStack Query cache keys. */
export const QUERY_KEYS = {
  account: ["account"] as const,
  ai: ["ai"] as const,
  designs: ["designs"] as const,
  design: (id: string) => ["designs", id] as const,
  room: (id: string) => ["rooms", id] as const,
  rooms: ["rooms"] as const,
  roomTakes: (id: string) => ["rooms", id, "takes"] as const,
  /** A room's "Change with AI" while it runs (a mutation key), so the photo page can show it on the photo. */
  roomTakeChange: (id: string) => ["rooms", id, "take-change"] as const,
  library: ["library"] as const,
  palettes: ["palettes"] as const,
  plan: (id: string) => ["plans", id] as const,
  plans: ["plans"] as const,
  catalog: (roomType: string) => ["catalog", roomType] as const,
  products: ["products"] as const,
} as const

/** Browser storage keys. The theme key is also read by the pre-paint script in index.html. */
export const STORAGE_KEYS = {
  theme: "designapp-theme",
  ai: "designapp.ai",
  /** When each email last asked for a password reset, in this tab. */
  resetSent: "designapp.reset-sent",
  /** The room builder's catalog sections the user collapsed, by name. */
  builderCollapsed: "designapp.builder.collapsed",
  /** The photo look the user last picked in Generate photo (`PHOTO_LOOK`). */
  photoLook: "designapp.photo-look",
} as const

/** Limits. The API's own limits are named next to each. */
export const LIMITS = {
  /** Photo uploads: Application Constants.Photos.MaxUploadMegabytes. */
  photoMegabytes: 15,
  photoBytes: 15 * 1024 * 1024,
  /** Domain Constants.Designs. */
  design: { name: 80, description: 300, rooms: 20 },
  /** Api Constants.Accounts.MinPasswordLength. */
  minPasswordLength: 8,
  /** How far a view zooms: from the whole picture to 8 times, 1.5 times per button press, and per pixel of a wheel turn. */
  zoom: { min: 1, max: 8, step: 1.5, wheel: 0.0015 },
  /** A press that moves less than this (CSS px) is a tap, not a drag. */
  tapSlop: 5,
  /** Failed room and built-room loads tried again (a 404 never is). */
  roomRetries: 2,
} as const

/** Timings in milliseconds. */
export const TIMINGS = {
  /** How long the account answer is reused. */
  accountStaleMs: 60_000,
  /** The wait before asking for another reset email (Api Constants.Accounts.ResetEmailCooldown). */
  resetCooldownMs: 60_000,
} as const

/** File types. Mirrors what the API reads (Infrastructure Constants.Messages.UnsupportedPhoto). */
export const MIME = {
  json: "application/json",
  photos: ["image/jpeg", "image/png", "image/webp"],
  anyImage: "image/*",
  /** Other names systems give the photo types (older browsers and some tools call a JPEG `image/jpg` or `image/pjpeg`). */
  photoAliases: ["image/jpg", "image/pjpeg"],
  /** The file endings of the photo types, for files a system gives no type (or a generic one). */
  photoExtensions: [".jpg", ".jpeg", ".jfif", ".png", ".webp"],
} as const

// Enums. Each mirrors the API enum of the same name (Domain or Application Constants) and is sent
// as its name in JSON; the type is derived from the values, so the two never drift apart.

/** Which AI reads photos and makes them: the free built-in fakes, or Claude and FLUX. */
export const AI_MODE = { Fake: "Fake", Real: "Real" } as const

export type AiMode = (typeof AI_MODE)[keyof typeof AI_MODE]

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

/** Catalog style names, shared with the plan API. */
export const OBJECT_STYLES = {
  Modern: "Modern",
  Traditional: "Traditional",
  Scandinavian: "Scandinavian",
  MidCentury: "Mid-century modern",
  Industrial: "Industrial",
  Coastal: "Coastal",
  Farmhouse: "Farmhouse",
  Bohemian: "Bohemian",
  Transitional: "Transitional",
  Rustic: "Rustic",
  Glam: "Glam",
  BenchSeat: "Bench seat · slim arms",
  RolledTufted: "Rolled arms · button backs",
  PillowBack: "Loose pillow backs · wide arms",
  TrackArms: "Track arms · divided cushions",
  ChannelBack: "Channel-stitched back · rounded arms",
  CrossedTrestle: "Crossed trestle · thick top",
  MetalGlass: "Metal frame · glass top",
  PedestalTop: "Pedestal base · beveled top",
  OpenShelf: "Open lower shelf · solid top",
  DrawerStorage: "Concealed drawer · slab top",
  OpenMedia: "Open media shelves · low plinth",
  SlattedMedia: "Slatted doors · center bay",
  DrawerMedia: "Wide drawers · raised legs",
  GlassMedia: "Glass doors · metal base",
  ShakerMedia: "Framed doors · open equipment shelf",
  BorderedRug: "Double border · inset field",
  StripedRug: "Wide bands · contrast stripes",
  DiamondRug: "Diamond lattice · inset border",
  RibbedRug: "Ribbed weave · tonal bands",
  MedallionRug: "Central medallion · corner accents",
  OpenBookcase: "Open back · equal shelves",
  GridBookcase: "Cube compartments · full back",
  LadderBookcase: "Leaning sides · stepped shelves",
  DrawerBookcase: "Low drawers · open upper shelves",
  AsymmetricBookcase: "Offset dividers · mixed shelf heights",
  DrumShade: "Drum shade · enclosed diffuser",
  ConeShade: "Tapered shade · open underside",
  GlobeShade: "Opal globe · collar mount",
  PleatedShade: "Pleated shade · rolled rim",
  CageShade: "Open cage · exposed bulb",
  CylinderPlanter: "Straight ceramic pot · saucer",
  TaperedPlanter: "Tapered pot · rolled rim",
  BowlPlanter: "Low bowl · raised foot",
  RaisedPlanter: "Raised planter · open frame",
  WovenPlanter: "Woven basket · banded rim",
  SlimScreen: "Edge-to-edge screen · slim bezel",
  FramedScreen: "Picture-frame bezel · matte inset",
  SoundbarScreen: "Raised screen · integrated soundbar",
  RecessedScreen: "Deep surround · recessed screen",
  BacklitScreen: "Floating screen · light halo",
  PipedCushion: "Piped edges · single cushion",
  TuftedCushion: "Button tufting · deep seams",
  ChanneledCushion: "Channel quilting · segmented top",
  LayeredCushion: "Stacked pads · contrast band",
  BoxedCushion: "Boxed edges · stitched corners",
  SpindleChair: "Spindle back · open sides",
  SlatChair: "Slatted back · shaped seat",
  ShellChair: "Wraparound shell · tapered legs",
  UpholsteredChair: "Padded back · cushioned seat",
  ArmChair: "Open arms · framed back",
  MantelFire: "Deep mantel · inset firebox",
  LinearFire: "Wide firebox · flush surround",
  StoveFire: "Glazed stove · raised feet",
  HearthFire: "Raised hearth · framed opening",
  ArchedFire: "Arched firebox · projecting shelf",
  OpenBasket: "Open weave · side handles",
  LiddedBasket: "Fitted lid · loop handle",
  WireBasket: "Open wire frame · raised rim",
  HandledBasket: "Solid weave · tall handles",
  LinedBasket: "Fabric lining · folded rim",
  PictureWindow: "Unbroken pane · narrow frame",
  CasementWindow: "Paired casements · center mullion",
  SashWindow: "Double sash · meeting rail",
  GridWindow: "Divided panes · deep rails",
  TransomWindow: "Upper transom · wide lower panes",
  FlushDoor: "Flush slab · lever handle",
  ShakerDoor: "Two inset panels · square rails",
  GlazedDoor: "Glazed upper panel · solid base",
  PlankDoor: "Vertical boards · pull handle",
  ThreePanelDoor: "Three stacked panels · stepped trim",
  FlushReveal: "Flush reveal · narrow edge",
  DeepReveal: "Deep reveal · broad casing",
  BeadedReveal: "Stepped casing · inner bead",
  LinedReveal: "Contrast lining · squared edges",
  PilasterReveal: "Side pilasters · raised cap",
  SlimFrame: "Thin frame · full-size face",
  MattedFrame: "Wide mat · narrow outer frame",
  BeveledFrame: "Beveled surround · inset face",
  DoubleFrame: "Double frame · contrasting inner rim",
  GalleryFrame: "Deep gallery frame · floated face",
  FloatingShelf: "Floating slab · hidden mount",
  BracketShelf: "Visible brackets · solid shelf",
  BoxShelf: "Box frame · deep ledge",
  RailShelf: "Raised front rail · shallow ledge",
  TierShelf: "Two tiers · open sides",
  ColumnRadiator: "Round columns · exposed headers",
  PanelRadiator: "Flat panel · narrow ribs",
  TubeRadiator: "Horizontal tubes · open gaps",
  FinRadiator: "Vertical fins · recessed frame",
  CoverRadiator: "Slatted cover · top ledge",
  MinimalClock: "Plain dial · baton hands",
  StationClock: "Bold hour marks · raised rim",
  RomanClock: "Roman numerals · stepped bezel",
  SquareClock: "Square surround · inset round dial",
  PendulumClock: "Lower pendulum · raised dial",
  PlainNiche: "Flush lip · open recess",
  LinedNiche: "Contrast lining · deep edge",
  SingleNiche: "One shelf · open lower bay",
  TierNiche: "Three levels · inset ledges",
  LitNiche: "Concealed upper light · stepped edge",
  SlotVent: "Single outlet · flush front",
  LouverVent: "Open louvers · projecting grille",
  PanelVent: "Split fascia · lower outlet",
  PerforatedVent: "Perforated grille · solid sides",
  LinearVent: "Wide linear outlet · contrasting trim",
  TrimlessSpot: "Trimless aperture · recessed lens",
  ReflectorSpot: "Deep reflector · ring trim",
  BaffleSpot: "Ribbed baffle · recessed lens",
  AdjustableSpot: "Tilting head · open ring",
  DiffusedSpot: "Flush diffuser · broad bezel",
  CylinderTrack: "Cylinder heads · slim rail",
  GlobeTrack: "Globe heads · individual collars",
  ConeTrack: "Cone shades · swiveling stems",
  BarTrack: "Linear diffuser · low rail",
  BoxTrack: "Square heads · adjustable mounts",
  SmoothColumn: "Smooth shaft · flush ends",
  FlutedColumn: "Fluted shaft · raised base",
  PaneledColumn: "Inset panels · capped top",
  BandedColumn: "Segmented shaft · raised bands",
  TaperedColumn: "Tapered shaft · projecting plinth",
  SlabBarFront: "Flat fronts · long bar pulls",
  ShakerKnobFront: "Recessed panels · knobs",
  FlutedEdgeFront: "Vertical fluting · edge pulls",
  HandlelessFront: "Flat fronts · recessed pulls",
  ShakerCupFront: "Recessed panels · cup pulls",
  GooseneckSink: "Tall gooseneck · clean rim",
  BridgeSink: "Bridge tap · twin handles",
  PullDownSink: "Pull-down tap · rounded head",
  DrainboardSink: "Grooved drainboard · gooseneck",
  WorkstationSink: "Workstation ledge · pull-down tap",
  LegFrameIsland: "Open base · four posts",
  WaterfallIsland: "Waterfall ends · closed storage",
  DisplayShelfIsland: "Open tiers · panel ends",
  DrawerIsland: "Full-width drawers · recessed plinth",
  SeatingIsland: "Seating overhang · open knee space",
  BarFridge: "Straight bar handles",
  PocketFridge: "Recessed pocket handles",
  RetroFridge: "Rounded doors · chrome latch",
  DisplayFridge: "Flush display · edge pulls",
  PanelFridge: "Framed panels · round knobs",
  GasCooker: "Gas burners · cast grates",
  InductionCooker: "Induction glass · marked zones",
  RadiantCooker: "Radiant glass · concentric zones",
  FlexZoneCooker: "Induction glass · linked cooking zone",
  SolidPlateCooker: "Raised electric hotplates",
  HiddenControlDishwasher: "Panel front · hidden controls",
  VisibleControlDishwasher: "Front controls · recessed handle",
  BarPullDishwasher: "Tubular bar · flat front",
  PocketDishwasher: "Pocket grip · uninterrupted panel",
  FramedDishwasher: "Framed panel · compact handle",
  ChimneyHood: "Tapered canopy · narrow chimney",
  PyramidHood: "Sloping pyramid · wide intake",
  AngledHood: "Angled face · low-profile intake",
  BoxHood: "Rectangular chimney · deep canopy",
  IntegratedHood: "Flush extractor · shallow fascia",
  SingleSlabBacksplash: "Single slab · fine edge",
  BorderedSlabBacksplash: "Framed slab · raised border",
  JointedSlabBacksplash: "Paired slabs · vertical seam",
  LedgeSlabBacksplash: "Continuous slab · display ledge",
  TrimmedSlabBacksplash: "Slab · metal edge trim",
  FourPostTable: "Straight legs · slim apron",
  SledTable: "Metal sled frames · slab top",
  TwinPedestalTable: "Twin columns · broad feet",
  CaneBackChair: "Cane insert · framed back",
  FourLegStool: "Tapered legs · foot rails",
  SledStool: "Metal sleds · low footrest",
  PedestalStool: "Central pedestal · round footrest",
  TripodStool: "Three splayed legs · cross braces",
  BoxFrameStool: "Square frame · wraparound footrest",
  PedalBin: "Hinged lid · step pedal",
  SwingLidBin: "Swing flap · raised lid",
  OpenTopBin: "Open top · wide rim",
  TouchLidBin: "Flat lid · push catch",
  SensorBin: "Automatic lid · sensor panel",
  SideFrameShelf: "Metal side frames · open shelves",
  OpenLegBench: "Open base · timber legs",
  DrawerBench: "Storage base · pull-out drawers",
  CubbyBench: "Open storage · divided cubbies",
  ChannelBench: "Channel upholstery · panel ends",
  LiftTopBench: "Lift-up seat · lidded storage",
  OpenTierTrolley: "Open tiers · caster wheels",
  DrawerTrolley: "Full-width drawer · lower shelf",
  BasketTrolley: "Wire baskets · metal frame",
  RailTrolley: "Side rails · tray shelves",
  CupboardTrolley: "Closed cupboard · rolling base",
  PanelBed: "Solid panel headboard",
  SpindleBed: "Spindle headboard",
  ChannelBed: "Channel headboard",
  WingbackBed: "Wingback headboard",
  DrawerBed: "Under-bed drawers",
  PanelWardrobe: "Shaker doors",
  MirrorWardrobe: "Mirrored sliding doors",
  FlutedWardrobe: "Fluted doors",
  OpenWardrobe: "Open rail and shelves",
  SlabWardrobe: "Slab sliding doors",
  OpenNightstand: "Open shelf",
  DrawerNightstand: "Drawer and shelf",
  DoubleNightstand: "Two drawers",
  FlutedNightstand: "Fluted front",
  PedestalNightstand: "Pedestal with tray top",
  FramedDrawers: "Framed drawers",
  HandlelessDrawers: "Handleless drawers",
  FlutedDrawers: "Fluted drawers",
  SplitDrawers: "Split top drawers",
  ShelfDrawers: "Shelf and drawers",
  WritingDesk: "Writing desk",
  PedestalDesk: "One drawer pedestal",
  TwinDrawerDesk: "Two slim drawers",
  ShelfDesk: "Side shelving",
  TrestleDesk: "Trestle legs",
  SlatHeadboard: "Vertical wood slats",
  WideChannelHeadboard: "Wide padded channels",
  GridHeadboard: "Padded square grid",
  FrameHeadboard: "Framed panels",
  PlankHeadboard: "Staggered wood planks",
  TaskSwivel: "Mesh task chair",
  ShellSwivel: "Armless shell",
  PaddedSwivel: "Padded loop-arm chair",
  HeadrestSwivel: "Split back and headrest",
  LowSwivel: "Low barrel back",
  ClawfootTub: "Roll top · claw feet",
  SlipperTub: "Slipper · raised back",
  PanelledTub: "Built-in · panelled front",
  SquareRimTub: "Square · thin rim",
  SlattedTub: "Slatted wood surround",
  LinearDrainTray: "Linear drain",
  CentreDrainTray: "Centre drain · raised rim",
  SlattedTray: "Timber duckboard",
  RidgedTray: "Anti-slip ridges",
  RaisedLipTray: "Deep lip · corner drain",
  FramelessGlass: "Frameless glass · clamps",
  GridGlass: "Black grid frame",
  FramedGlass: "Slim metal frame",
  ReededGlass: "Reeded glass",
  RainHeadGlass: "Frameless · rain head",
  CloseCoupledToilet: "Close-coupled · lever flush",
  SkirtedToilet: "Skirted · smooth sides",
  SquareToilet: "Square pan",
  SlimSeatToilet: "Slim seat · slim cistern",
  SmartToilet: "Bidet seat · side controls",
  DrawerVanity: "Two drawers · bar pulls",
  FramedVanity: "Framed doors · knobs",
  ReededVanity: "Reeded front",
  OpenShelfVanity: "Drawer · open shelf",
  FloatingVanity: "Wall-hung · handleless",
  RoundRungRail: "Straight round rungs",
  CurvedRungRail: "Curved rungs",
  FlatBarRail: "Flat bars in groups",
  FlatPanelRail: "Flat panel · single bar",
  UprightTubeRail: "Vertical tubes",
  RoundRungLadder: "Round rungs",
  TaperedLadder: "Tapered · narrow top",
  ShelfLadder: "Ladder with shelves",
  SlatLadder: "Wide flat slats",
  HookLadder: "Metal rungs · hooks",
  TwinMirrorCabinet: "Two mirror doors",
  TripleMirrorCabinet: "Three mirror doors",
  NicheMirrorCabinet: "Mirror doors · open shelf",
  FramedMirrorCabinet: "Framed doors · cornice",
  ArchedMirrorCabinet: "Arched mirror doors",
  ChromeDoorWasher: "Chrome ring door",
  DarkDoorWasher: "Large dark door",
  TouchPanelWasher: "Black touch panel",
  PedestalWasher: "Pedestal drawer",
  IntegratedWasher: "Integrated cabinet door",
  SlattedStool: "Slatted seat",
  BlockStool: "Solid block",
  WireLegStool: "Wire hairpin legs",
  ShelfStool: "Lower shelf",
  SaddleStool: "Saddle seat",
  FramedGlassDisplay: "Framed glass doors",
  MetalGlassDisplay: "Black frame · glass sides",
  OpenDisplay: "Open shelving",
  ArchedDisplay: "Arched glass doors",
  ReededGlassDisplay: "Reeded glass doors",
  GlazedHutch: "Glazed upper doors",
  PlateRackHutch: "Open plate rack",
  ArchedHutch: "Arched upper doors",
  CrossBarHutch: "Cross-bar glass doors",
  OpenShelfHutch: "Open shelves on metal posts",
  FlapBar: "Drop-down flap",
  GlassDoorBar: "Glass doors",
  ReededBar: "Reeded doors",
  OpenShelfBar: "Open shelves · hanging glasses",
  ArchedBar: "Arched glass doors",
  CubbyWineRack: "Square cubbies",
  LatticeWineRack: "Diamond lattice",
  LayeredWineRack: "Open slatted tiers",
  GlassDoorWineRack: "Glass door",
  DrawerWineRack: "Cubbies over a drawer",
  TrayHighChair: "Padded back · tray",
  StepHighChair: "Adjustable wooden frame",
  SlattedHighChair: "Spindle back · wooden tray",
  PedestalHighChair: "Pedestal base",
  FoldingHighChair: "Folding crossed legs",
  TripodPlantStand: "Tripod legs",
  FramePlantStand: "Black metal frame",
  ColumnPlantStand: "Pale column",
  BlockPlantStand: "Solid square plinth",
  RingPlantStand: "Gold hoop stand",
  LiftColumnDesk: "Twin lifting columns",
  CFrameDesk: "C-frame · open front",
  FourLegStandingDesk: "Four-leg frame",
  DrawerStandingDesk: "Slim drawer · lift columns",
  RiserStandingDesk: "Monitor shelf · lift columns",
  BarPullFile: "Bar pulls · plinth",
  LabelHolderFile: "Label holders · cup pulls",
  RecessedPullFile: "Recessed pulls",
  WoodTopFile: "Wood top · splayed legs",
  CasterFile: "Rolling · caster wheels",
  OakFramePinboard: "Oak frame",
  AluminiumPinboard: "Slim aluminium frame",
  FramelessPinboard: "Frameless",
  TilePinboard: "Six cork tiles",
  ArchedPinboard: "Arched wood frame",
  TrayWhiteboard: "Aluminium frame · pen tray",
  FramelessWhiteboard: "Frameless",
  WoodFrameWhiteboard: "Wood frame · ledge",
  BlackFrameWhiteboard: "Black frame",
  StandoffWhiteboard: "Metal standoffs",
  PanelScreen: "Upholstered panels",
  SlatScreen: "Angled louvre slats",
  ShojiScreen: "Shoji grid",
  CaneScreen: "Cane webbing",
  ArchedScreen: "Arched panels",
  CubeDivider: "Open cube grid",
  StaggeredDivider: "Staggered uprights",
  MetalFrameDivider: "Black metal frame",
  CupboardDivider: "Cupboard base",
  ArchedDivider: "Arched top",
  GrassPlanterDivider: "Plain trough",
  TrellisPlanterDivider: "Trough with trellis",
  FramePlanterDivider: "Trough on metal frame",
  LeggedPlanterDivider: "Trough on wooden legs",
  TieredPlanterDivider: "Two stepped troughs",
  BracketWallShelves: "Black brackets",
  CubeWallShelves: "Four box shelves",
  StaggeredWallShelves: "Staggered boards",
  MetalFrameWallShelves: "Black side frames",
  PipeWallShelves: "Industrial pipes",
  TimberLadderShelf: "Open leaning ladder",
  MetalLadderShelf: "Black metal rails",
  DrawerLadderShelf: "Bottom drawer",
  DeskLadderShelf: "Pull-up desk shelf",
  BoxLadderShelf: "Box shelves · upright back",
  LadderBunk: "Open guard rails",
  PanelBunk: "Solid panel guards",
  HouseBunk: "House-shaped roof",
  MetalBunk: "Black metal frame",
  CurtainBunk: "Side curtains",
  SlattedCrib: "Spindle sides",
  PanelEndCrib: "Solid end panels",
  RoundedCrib: "Rounded end boards",
  ClearSideCrib: "Clear side panels",
  RockerCrib: "Wooden rockers",
  LidChest: "Wooden lid",
  HandHoleChest: "Rounded · hand holes",
  PanelledChest: "Panelled front",
  CushionChest: "Cushion seat lid",
  OpenFrontChest: "Open top · low front",
  BinGridUnit: "Coloured bins",
  SlopedBinUnit: "Tilted bins",
  DoorToyUnit: "Doors · open top row",
  DrawerToyUnit: "Coloured drawers",
  OpenShelfToyUnit: "Open cubbies",
  PearBeanbag: "Pear shape",
  PuffBeanbag: "Round pouf",
  ChairBeanbag: "Chair with arms",
  CubeBeanbag: "Soft cube",
  PanelledBeanbag: "Two-tone panels",
  RoundLegPlayTable: "Splayed round legs",
  PanelSidePlayTable: "Panel sides",
  DrawerPlayTable: "Drawer under top",
  PedestalPlayTable: "Pedestal base",
  RimTrayPlayTable: "Raised rim top",
  PlainTent: "Plain fabric",
  StripedTent: "Stripes",
  ScallopTent: "Scalloped trim",
  WindowTent: "Round windows",
  PompomTent: "Pompoms",
  LedgeBookRack: "Stepped ledges",
  SlingBookRack: "Fabric slings",
  BinBaseBookRack: "Ledges over bins",
  HouseBookRack: "House-shaped top",
  SideFrameBookRack: "A-frame sides",
  FabricBinCubes: "Fabric bins",
  WickerBinCubes: "Woven baskets",
  BottomBinCubes: "Bottom-row bins",
  DoorBinCubes: "Bottom doors",
  LeggedBinCubes: "Splayed legs",
  BranchTreeShelf: "Angled branches",
  StaggeredTreeShelf: "Alternating shelves",
  TriangleTreeShelf: "Triangle fir shape",
  BoxTreeShelf: "Book-end branches",
  PotTreeShelf: "Pot base",
  StarStickers: "Stars",
  RainbowStickers: "Rainbow",
  BalloonStickers: "Balloons",
  CloudStickers: "Clouds",
  DotStickers: "Polka dots",
  RulerChart: "Plain ruler",
  ArrowChart: "Arrow",
  GiraffeChart: "Giraffe",
  TreeChart: "Tree",
  RocketChart: "Rocket",
  MountainMural: "Mountains",
  ForestMural: "Pine forest",
  SpaceMural: "Space",
  RainbowMural: "Rainbow",
  WaveMural: "Sea waves",
  LouvreShoe: "Louvred doors",
  FramedShoe: "Framed panel doors",
  LeggedShoe: "Flat doors · splayed legs",
  FlutedShoe: "Fluted doors",
  ShelfShoe: "Open slanted shelves",
  BarPullTilt: "Long bar pulls",
  LeggedTilt: "On wooden legs",
  DrawerTopTilt: "Drawer on top",
  SlatTilt: "Slatted flaps",
  CaneTilt: "Cane flaps",
  SplayedBench: "Splayed round legs",
  PanelSideBench: "Panel sides",
  SlatSeatBench: "Slatted seat",
  MetalBench: "Black metal frame",
  DrawerHallBench: "Drawers under seat",
  BoardHooks: "Hooks on a board",
  KnobHooks: "Knob-ended pegs",
  DoubleHooks: "Double hooks",
  BarHooks: "Hooks on a metal rod",
  BlockHooks: "Fold-down blocks",
  PlankHookShelf: "Plank shelf · side supports",
  SlatHookShelf: "Slatted shelf · guard rail",
  CubbyHookShelf: "Cubbies under shelf",
  BracketHookShelf: "Black metal brackets",
  MirrorHookShelf: "Mirror panel",
  RoundPegRail: "Round pegs",
  KnobPegRail: "Knob pegs",
  SquarePegRail: "Square pegs",
  ScallopPegRail: "Scalloped board",
  DiscPegRail: "Disc pegs",
  PanelHallTree: "Panelled back",
  SlatHallTree: "Slatted back",
  MetalHallTree: "Black metal frame",
  MirrorHallTree: "Mirror back",
  CubbyHallTree: "Cubbies under seat",
  TubeClothesRail: "Straight tube frame",
  AFrameClothesRail: "Wooden A-frame",
  ShelfClothesRail: "Slatted bottom shelf",
  ArchClothesRail: "Arched top",
  DoubleClothesRail: "Double bar",
  TripodCoatStand: "Tripod feet",
  DiscCoatStand: "Round weighted base",
  BranchCoatStand: "Spiral pegs",
  CurvedCoatStand: "Upturned arms",
  CrossCoatStand: "Square post · cross base",
  DrumUmbrella: "Solid drum · band",
  WireUmbrella: "Open wire frame",
  SlottedUmbrella: "Slotted sides",
  SquareFrameUmbrella: "Square open frame",
  RibbedUmbrella: "Ribbed drum",
  StraightCeramic: "Straight cylinder",
  FlaredCeramic: "Flared top",
  BandedCeramic: "White bands",
  BellyCeramic: "Rounded belly",
  SquareCeramic: "Square",
  PanelLaundryShelves: "Solid side panels",
  SlatLaundryShelves: "Slatted shelves · square posts",
  MetalLaundryShelves: "Black metal frame",
  WireLaundryShelves: "Chrome wire shelves",
  LadderLaundryShelves: "Leaning ladder",
  ConcertinaAirer: "Concertina arms",
  FrameAirer: "Tilt-out frame",
  LadderWallAirer: "Wooden wall ladder",
  RetractLineAirer: "Retractable lines",
  FanAirer: "Fan of arms",
  WingedAirer: "Fold-out wings",
  TowerAirer: "Three-tier tower",
  AFrameAirer: "A-frame",
  FlatTopAirer: "Flat top · crossed legs",
  ScissorAirer: "Scissor tower",
  ArchEndPulley: "Arched iron ends · laths",
  FlatEndPulley: "Wooden end boards",
  TubePulley: "Tube frame",
  TwoTierPulley: "Two levels",
  OvalPulley: "Oval hoop",
  XLegBoard: "Crossed metal legs",
  TBaseBoard: "Single column · H foot",
  WoodLegBoard: "Crossed wooden legs",
  ShelfBoard: "Wire shelf underneath",
  IronRestBoard: "Wire iron rest",
  FlatDoorBoard: "Flat door",
  ShakerDoorBoard: "Framed door",
  MirrorDoorBoard: "Mirrored door",
  SlatDoorBoard: "Slatted door",
  OpenNicheBoard: "Open niche · board showing",
  PanelClosetRail: "Side panels · shelves",
  PostClosetRail: "Black steel posts",
  WireClosetRail: "Chrome wire shelves",
  TrackClosetRail: "Wall track · brackets",
  RollingClosetRail: "Rolling rack · casters",
  FlatDrawerIsland: "Flat fronts · grooves",
  ShakerDrawerIsland: "Framed fronts · knobs",
  BarPullIsland: "Flat fronts · bar pulls",
  OpenBayIsland: "Drawers over an open bay",
  LeggedIsland: "Slim legs · shallow drawers",
  SlantShoeShelves: "Slanted shelves",
  CubbyShoeShelves: "Cubby grid",
  SlatShoeShelves: "Slatted shelves",
  WireShoeShelves: "Chrome wire shelves",
  RodShoeShelves: "Black frame · rod rests",
} as const

/** Secondary finishes and proportions of the selected style. The main surface keeps the user’s color and material. */
export const STYLE_DETAILS: Partial<Record<ObjectStyle, { trim: string; finish: string; profile: number; taper: number }>> = {
  Modern:       { trim: "#44484A", finish: "brushed steel", profile: 0.75, taper: 0.90 },
  Traditional:  { trim: "#66432E", finish: "walnut",       profile: 1.30, taper: 0.78 },
  Scandinavian: { trim: "#C9AB83", finish: "oak",          profile: 0.90, taper: 0.52 },
  MidCentury:   { trim: "#845B3C", finish: "walnut",       profile: 0.80, taper: 0.36 },
  Industrial:   { trim: "#393A39", finish: "black metal",  profile: 0.66, taper: 1.00 },
  Coastal:      { trim: "#D2C2A3", finish: "bleached oak", profile: 1.05, taper: 0.80 },
  Farmhouse:    { trim: "#99734F", finish: "oak",          profile: 1.35, taper: 0.92 },
  Bohemian:     { trim: "#B58D62", finish: "rattan",       profile: 1.15, taper: 0.66 },
  Transitional: { trim: "#867565", finish: "oak",          profile: 1.00, taper: 0.74 },
  Rustic:       { trim: "#866546", finish: "oak",          profile: 1.42, taper: 0.95 },
  Glam:         { trim: "#C7A76A", finish: "brass",        profile: 1.20, taper: 0.46 },
}

/** A persisted style key. */
export type ObjectStyle = keyof typeof OBJECT_STYLES

/** Each style's key, to compare against (`item.style === OBJECT_STYLE.TrackArms`), never a string literal. */
export const OBJECT_STYLE = Object.fromEntries(Object.keys(OBJECT_STYLES).map((key) => [key, key])) as { [K in ObjectStyle]: K }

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
 * The steps of Build a room after its two ways to start, in the address (`/build?step=walls`) so the browser's Back
 * goes back a step: the walls, the floor, or a photo to read. None is the start, choosing a way.
 */
export const BUILD_STEP = { Walls: "walls", Floor: "floor", Photo: "photo" } as const

export type BuildStep = (typeof BUILD_STEP)[keyof typeof BUILD_STEP]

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
export const PHOTO_LOOK = { Exact: "Exact", Realistic: "Realistic" } as const

export type PhotoLook = (typeof PHOTO_LOOK)[keyof typeof PHOTO_LOOK]

/** The photo looks' names and what each gives, as the user reads them. */
export const PHOTO_LOOK_NAMES: Record<PhotoLook, { name: string; gives: string }> = {
  Exact: { name: "Exact layout", gives: "Follows the 3D view closely: every color and place as planned" },
  Realistic: { name: "Realistic photo", gives: "Looks like a real photo; places as planned, colors and materials a little freer" },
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

/**
 * The room builder (Domain Constants.Plans and Application Constants.Builder). Walls in metres, objects in
 * centimetres; positions snap to the grid; the 3D view sent for a photo is `guide` pixels (the photo's 4:3, and
 * under the one megapixel the image model charges for).
 */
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
  minFov: 35,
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
  materialLength: 40,
  descriptionLength: 300,
  /** The longest extra instructions for the photo (Application Constants.Builder.MaxInstructionsLength). */
  instructionsLength: 500,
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
  autosaveMs: 800,
  /** How long a section takes to open or close (its height and fade), in ms; the Collapse classes' duration-200 matches it. */
  foldMs: 200,
  /** How long a failed save waits before it is tried again, in ms. */
  saveRetryMs: 4000,
  guide: { width: 1024, height: 768 },
  /** How long the 3D view waits after the room last changed before checking whether something blocks its view, in ms. */
  blockedCheckMs: 400,
  /** The width of each view's small picture on the Generate photo screen, in pixels. */
  viewPictureWidth: 240,
  /** How many photos are made at the same time when several views are picked. */
  photosAtOnce: 3,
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
  orbit: { fov: 40, azimuth: 0.65, polar: 0.9, minPolar: 0.02, maxPolar: 1.48, margin: 1.12, minZoom: 0.7, maxZoom: 3, zoomStep: 1.2, turn: Math.PI / 12, maxPixelRatio: 1.5 },
  preview: { wallFurnitureGap: 12, wallSwing: 0.42, wallMinPolar: 1.25, wallPolar: 1.5, fov: 35, sky: 0.55, sun: 1.3, environment: 0.45, sunAt: [2, 4, 3] as [number, number, number], polar: 1.2, azimuth: 0.6, margin: 1.1, closest: 0.45, farthest: 3 },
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
      { words: ["marble", "travertine", "limestone", "soapstone"], roughness: 0.25, metalness: 0, texture: "veins", tile: 0.9, rough: true },
      { words: ["terrazzo", "granite", "stone", "slate", "concrete", "microcement", "resin"], roughness: 0.6, metalness: 0, texture: "speckle", tile: 0.4, bump: 0.35, rough: true },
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
    contact: { reach: 0.12, darkness: 0.5, openShare: 0.5, band: 0.35, bandDarkness: 0.28 },
    /**
     * How bright the whole 3D picture is drawn (1 as lit): a little under, as the image model copies the guide's
     * brightness and a fully lit guide made its photos look washed out.
     */
    exposure: 0.9,
    /** How much the studio light around the room shows in shiny things (metals, gloss) and lights the room at midday. */
    environment: 0.35,
    roomDetail: { key: 0.58, sky: 0.76, reflection: 0.14, shadowMargin: 0.35, offset: [-2.4, 1.25, 2.2] as [number, number, number] },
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
     * point light each, up to `cap` (more only glow), as strong as `ceiling`, `lamp` or `strip` (cabinets lit beneath)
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
      strip: { intensity: 0.6, distance: 2 },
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
    /** The least distance to the wall in view used to fit the lens or turn towards it, in cm (the API's Camera.MinFitDistance). */
    minFitDistance: 50,
    /**
     * The share of the picture one object may fill before the 3D view warns that it blocks the view (something standing
     * where the camera is, such as a cabinet in its corner); and how much smaller than the guide the check draws. In
     * twelve test rooms a blocked corner filled 55–67% and an open view at most 24%.
     */
    blockedShare: 0.4, blockedScale: 8,
  },
  start: { roomType: "LivingRoom" as RoomType, width: 4, length: 5, height: 2.6, wall: "#E8E2D6", floor: "#B89B7A", floorType: "Wood" as FloorType },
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
  /** How many built rooms My designs lists before Show all. */
  plansShown: 8,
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

/** The user's theme choice; system follows the OS setting. */
export const THEME = { light: "light", dark: "dark", system: "system" } as const

export type Theme = (typeof THEME)[keyof typeof THEME]

/**
 * Whether a stored value is one of an enum's values.
 * @param values - The enum object, such as AI_MODE.
 * @param value - The value to check.
 */
export function isEnumValue<T extends Record<string, string>>(values: T, value: unknown): value is T[keyof T] {
  return typeof value === "string" && (Object.values(values) as string[]).includes(value)
}

/** What kind of thing an uploaded product is (Domain Constants.ProductCategory), in the order the choices are listed. */
export const PRODUCT_CATEGORY = {
  Furniture: "Furniture", Storage: "Storage", Lighting: "Lighting", Decor: "Decor", Textiles: "Textiles", Plants: "Plants", Other: "Other",
} as const

export type ProductCategory = (typeof PRODUCT_CATEGORY)[keyof typeof PRODUCT_CATEGORY]

/** How an uploaded product is drawn in 3D, by where it goes (Domain Constants.Products allows only these shapes). */
export const PRODUCT_PLACEMENTS = [
  { shape: ITEM_SHAPE.Box, label: "On the floor, a block" },
  { shape: ITEM_SHAPE.Cylinder, label: "On the floor, round" },
  { shape: ITEM_SHAPE.WallBox, label: "On a wall" },
] as const

/** Marking a product on a photo, and the limits of what is shared (Domain Constants.Products). */
export const PRODUCTS = {
  name: 60, material: 40, notes: 300,
  /** The smallest and biggest side of a product, in centimetres. */
  size: { min: 2, max: 400 },
  /** What a new product's size starts at, in centimetres. */
  defaultSize: { width: 60, depth: 60, height: 60 },
  /** How many parts of one photo can be marked, each in its own color. */
  maxAreas: 6,
  /** The longest side of the photo while marking, in pixels (a bigger photo is drawn smaller). */
  workingEdge: 1000,
  /** The smallest side of a marked rectangle, as a share of the photo's side (a smaller drag is a click). */
  minMark: 0.02,
  /** The longest side of a cropped image sent to the API, in pixels. */
  cropEdge: 1200,
  cropQuality: 0.9,
  /** Requests the transparent preview and clips its background in the scene and object masks. */
  cutout: { query: "cutout", alphaTest: 0.5 },
  /** How long the Upload screen takes to slide in or out, in milliseconds (keep equal to the duration classes in product-screen). */
  slideMs: 500,
  /** How many products of a category one request loads (the API's Products.PageSize). */
  pageSize: 40,
  /** The key of the catalog objects made from products (followed by the product's id). */
  keyPrefix: "upload-",
} as const

/** The colors the marked parts of a photo are painted in, one each. */
export const MARK_COLORS = ["#E4572E", "#2E86DE", "#17A589", "#F5B700", "#8E44AD", "#E84393"] as const

/** The upload form's field names for a product (the API's UploadProductForm). */
export const PRODUCT_FIELDS = {
  image: "image", source: "source", selectionX: "selectionX", selectionY: "selectionY", selectionWidth: "selectionWidth", selectionHeight: "selectionHeight", name: "name", planId: "planId", category: "category", shape: "shape", width: "width", depth: "depth", height: "height", color: "color", material: "material", notes: "notes",
} as const

/** Paint-like colors offered for every object: warm neutrals, earthy tones and a few deep accents. */
export const SWATCHES = [
  "#F4F1EA", "#E8DCC8", "#D8C3A5", "#C9A27E", "#B5543C", "#8C3B2E",
  "#D9C27A", "#A8B89A", "#7D8B6A", "#4F6B3A", "#9DB4C0", "#4A6274",
  "#2E4057", "#6E5A7E", "#8A8580", "#2F2C2A",
] as const

/** The names of the RAL Classic families, by the first digit of the code. */
export const RAL_FAMILIES: Record<string, string> = {
  "1": "Yellows and beiges",
  "2": "Oranges",
  "3": "Reds",
  "4": "Violets",
  "5": "Blues",
  "6": "Greens",
  "7": "Greys",
  "8": "Browns",
  "9": "Whites and blacks",
}

/** Messages shown to people: toasts, errors, empty states and confirm dialogs. */
export const MESSAGES = {
  passwordChanged: "Password changed. Sign in with the new one.",
  googleWindowBlocked: "Your browser blocked Google's window. Allow pop-ups for this site and try again.",
  googlePasswordRemoved: "Your old password was removed to keep the account safe. Use \"Forgot password?\" to set a new one.",
  editObjectUnavailable: "This product changed while the editor was open. Reopen it to try again.",
  network: "Can't reach DesignApp right now. Check your connection and try again.",
  notFound: "We couldn't find that.",
  tooLarge: `That photo is too large. Use one under ${LIMITS.photoMegabytes} MB.`,
  tooManyRequests: "That's a lot of tries in a short time. Try again in a little while.",
  serverError: "Something went wrong on our side. Try again in a moment.",
  pageFailed: "This page didn't load",
  pageFailedHint: "Reload to try again. If it keeps happening, check your connection.",
  unknownError: "Something went wrong. Try again.",
  uploadCancelled: "The upload was cancelled.",
  wrongFileType: "Use a JPG, PNG or WebP photo.",
  fileTooLarge: `That photo is over ${LIMITS.photoMegabytes} MB. Try a smaller one.`,
  signedOut: "Signed out",
  photoChanged: "The changed photo is ready.",
  /** A photo of a room was deleted. */
  photoDeleted: "The photo was deleted.",
  /** Asks before deleting one of a room's photos. */
  deletePhotoText: "The photo is deleted for good. When it is the room's photo, the next one takes its place.",
  photosFailed: (count: number, why: string) => `${count === 1 ? "One photo" : `${count} photos`} couldn't be made: ${why}`,
  savedToPlanDesign: "Saved to the room's design.",
  /** A view of a room's 360° photo saved as one of its photos. */
  panoramaViewSaved: "Saved as one of the room's photos.",
  /** A room's 360° photo that can't be shown. */
  panoramaLoadFailed: "Couldn't show the 360° photo. Reload the page to try again.",
  /** A photo was made the room's photo. */
  roomPhotoChosen: "This is now the room's photo.",
  photoPlanLeftOut: (names: string[]) => `Left out, as they didn't fit the room: ${names.join(", ")}. Add them from the left if you want them.`,
  planSaveFailed: "Couldn't save the room. It is tried again every few seconds; leave the page open until it says Saved.",
  planGone: "This room was deleted, in another tab or on another device, so changes to it can't be saved.",
  catalogLoadFailed: "Couldn't load the common objects. Reload the page.",
  /** A builder list the search leaves empty. */
  searchNoMatch: (noun: string, query: string) => `No ${noun} match “${query}”.`,
  /** A builder list that is empty with nothing searched. */
  listNoMatch: "None here; try Other below.",
  guideFailed: "Couldn't draw the 3D view of the room.",
  productSignIn: "Sign in to upload products: everyone can use them.",
  productNeedsMark: (name: string) => `Draw a rectangle round ${name} in the photo.`,
  productNeedsSize: (name: string) => `Give ${name} a width, depth and height between ${PRODUCTS.size.min} and ${PRODUCTS.size.max} cm.`,
  productNeedsName: "Name each marked part.",
  productAdded: (count: number) => (count === 1 ? "Added 1 product to the room. Everyone can use it now." : `Added ${count} products to the room. Everyone can use them now.`),
  productSaved: "Product saved.",
  productSaveFailed: "The product couldn't be saved.",
  productSuggestNeedsMark: "Draw a rectangle round the product first: the AI reads that part of the photo.",
  productSuggested: "Details filled in. Check them before you add the product.",
  productPhotoFailed: "The product's photo couldn't be loaded.",
  productShareFailed: (shared: number, error: string) => `${shared} shared before it stopped: ${error}`,
  productRemoved: "Product removed.",
  productsLoadFailed: "Couldn't load the uploaded products.",
  productsPickCategory: "Choose a category to see its products.",
  productsNoneInCategory: "Nobody shared a product in this category yet.",
  objectDescribed: (label: string) => `Added the ${label}. Drag it where it belongs.`,
  wallItemAdded: (label: string, wall: string) => `Added the ${label} to the ${wall.toLowerCase()}. Drag it into place.`,
  designUpdated: "Design updated",
  designDeleted: "Design deleted",
  roomRemoved: "Room removed",
  lastRoom: "A design needs at least one room. Delete the design instead.",
  removeRoomTitle: (label: string) => `Remove ${label.toLowerCase()}?`,
  removeRoomText: "The room and its photos are deleted. The rest of the design stays.",
  deleteDesignTitle: (name: string) => `Delete “${name}”?`,
  deleteDesignText: (rooms: string) => `Its ${rooms}, their photos and colors are deleted for good.`,
  deletePlanText: (photos: number) =>
    photos === 0
      ? "Its plan, walls and furniture are deleted for good."
      : `Its plan, walls and furniture are deleted for good. Its ${photos === 1 ? "photo stays" : `${photos} photos stay`} in your designs, without the 3D view.`,
  planDeleted: "Room deleted",
  plansLoadFailed: "We couldn't load the rooms you're building",
  designSignIn: "Sign in to see this design",
  designsSignIn: "Sign in to see your designs",
  designsInAccount: "Designs are saved to your account.",
  designsAnyDevice: "Designs are saved to your account, so you can open them on any device.",
  designNotFound: "We couldn't find that design",
  designLoadFailed: "We couldn't load this design",
  designMaybeDeleted: "It may have been deleted.",
  designsLoadFailed: "We couldn't load your designs",
  noDesigns: "No designs yet",
  noDesignsHint: "Build a room or start from a photo: its photos are saved to a design.",
  roomNotFound: "We couldn't find that room",
  roomMaybeRemoved: "It may have been removed. Build a room to start a new design.",
  libraryLoadFailed: "We couldn't load the sample houses",
  noSampleHouses: "No sample houses yet",
  noSampleHousesHint: "They appear here once the API has loaded them.",
  planOpenFailed: "We couldn't open this room",
  planMaybeDeleted: "It may have been deleted, or the link is wrong.",
  palettesLoadFailed: "The paint colors couldn't be loaded.",
} as const
