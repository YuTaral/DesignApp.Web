import type { ObjectStyle } from "@/lib/constants"

/** Construction options for bedroom products whose geometry differs from the shared catalog pieces. */
export const bedroomDesigns = {
  bedroomBed: ["PanelBed", "SpindleBed", "ChannelBed", "WingbackBed", "DrawerBed"],
  bedroomWardrobe: ["PanelWardrobe", "MirrorWardrobe", "FlutedWardrobe", "OpenWardrobe", "SlabWardrobe"],
  bedroomNightstand: ["OpenNightstand", "DrawerNightstand", "DoubleNightstand", "FlutedNightstand", "PedestalNightstand"],
  bedroomDresser: ["FramedDrawers", "HandlelessDrawers", "FlutedDrawers", "SplitDrawers", "ShelfDrawers"],
  bedroomDesk: ["WritingDesk", "PedestalDesk", "TwinDrawerDesk", "ShelfDesk", "TrestleDesk"],
  bedroomHeadboard: ["SlatHeadboard", "WideChannelHeadboard", "GridHeadboard", "FrameHeadboard", "PlankHeadboard"],
  bedroomSwivel: ["TaskSwivel", "ShellSwivel", "PaddedSwivel", "HeadrestSwivel", "LowSwivel"],
  bedroomHamper: ["OpenBasket", "LiddedBasket", "WireBasket", "HandledBasket", "LinedBasket"],
} satisfies Record<string, ObjectStyle[]>

const bedroomStyles = new Map<ObjectStyle, keyof typeof bedroomDesigns>(
  Object.entries(bedroomDesigns)
    .filter(([family]) => family !== "bedroomHamper")
    .flatMap(([family, options]) => options.map((style) => [style, family as keyof typeof bedroomDesigns] as const)),
)

/** Identifies a bedroom-only construction style even when the displayed product was renamed. */
export function bedroomFamilyForStyle(style: ObjectStyle) {
  return bedroomStyles.get(style)
}

/** Bedroom variants with their own or a shared construction model. */
export const bedroomFamilies = {
  "double bed": "bedroomBed",
  "king-size bed": "bedroomBed",
  "single bed": "bedroomBed",
  "wardrobe": "bedroomWardrobe",
  "three-door wardrobe": "bedroomWardrobe",
  "l-shaped corner wardrobe": "bedroomWardrobe",
  "nightstand": "bedroomNightstand",
  "round nightstand": "bedroomNightstand",
  "wide nightstand": "bedroomNightstand",
  "chest of drawers": "bedroomDresser",
  "tall chest of drawers": "bedroomDresser",
  "wide dresser": "bedroomDresser",
  "tallboy chest of drawers": "bedroomDresser",
  "wide chest of drawers": "bedroomDresser",
  "low chest of drawers": "bedroomDresser",
  "desk": "bedroomDesk",
  "small desk": "bedroomDesk",
  "l-shaped corner desk": "bedroomDesk",
  "dressing table": "bedroomDesk",
  "compact dressing table": "bedroomDesk",
  "console dressing table": "bedroomDesk",
  "headboard wall panel": "bedroomHeadboard",
  "tall headboard wall panel": "bedroomHeadboard",
  "upholstered headboard wall panel": "bedroomHeadboard",
  "swivel chair": "bedroomSwivel",
  "swivel reading chair": "sofa",
  "laundry hamper": "bedroomHamper",
  "double laundry hamper": "bedroomHamper",
  "tall laundry hamper": "bedroomHamper",
  "runner rug": "rug",
  "upholstered chair": "chair",
  "reading armchair": "sofa",
  "chaise longue": "sofa",
  "reading chair": "sofa",
  "bedroom chaise": "sofa",
  "upholstered bench": "kitchenBench",
  "storage bench": "kitchenBench",
  "wooden bench": "kitchenBench",
} satisfies Record<string, keyof typeof bedroomDesigns | "rug" | "chair" | "sofa" | "kitchenBench">
