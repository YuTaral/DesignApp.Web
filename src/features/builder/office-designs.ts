import type { ObjectStyle } from "@/lib/constants"

/** Construction choices for the home office products with their own geometry. */
export const officeDesigns = {
  officeStandingDesk: ["LiftColumnDesk", "CFrameDesk", "FourLegStandingDesk", "DrawerStandingDesk", "RiserStandingDesk"],
  officeFiling: ["BarPullFile", "LabelHolderFile", "RecessedPullFile", "WoodTopFile", "CasterFile"],
  officePinboard: ["OakFramePinboard", "AluminiumPinboard", "FramelessPinboard", "TilePinboard", "ArchedPinboard"],
  officeWhiteboard: ["TrayWhiteboard", "FramelessWhiteboard", "WoodFrameWhiteboard", "BlackFrameWhiteboard", "StandoffWhiteboard"],
  officeScreen: ["PanelScreen", "SlatScreen", "ShojiScreen", "CaneScreen", "ArchedScreen"],
  officeShelfDivider: ["CubeDivider", "StaggeredDivider", "MetalFrameDivider", "CupboardDivider", "ArchedDivider"],
  officePlanterDivider: ["GrassPlanterDivider", "TrellisPlanterDivider", "FramePlanterDivider", "LeggedPlanterDivider", "TieredPlanterDivider"],
  officeShelves: ["BracketWallShelves", "CubeWallShelves", "StaggeredWallShelves", "MetalFrameWallShelves", "PipeWallShelves"],
  officeLadder: ["TimberLadderShelf", "MetalLadderShelf", "DrawerLadderShelf", "DeskLadderShelf", "BoxLadderShelf"],
} satisfies Record<string, ObjectStyle[]>

/** Home office variants with their own or a shared construction model. */
export const officeFamilies = {
  "standing desk": "officeStandingDesk",
  "large work desk": "bedroomDesk",
  "corner desk": "bedroomDesk",
  "writing desk": "bedroomDesk",
  "black mesh office chair with armrests": "bedroomSwivel",
  "executive chair": "bedroomSwivel",
  "small task chair": "bedroomSwivel",
  "guest chair": "kitchenChair",
  "lounge chair": "chair",
  "office stool": "kitchenStool",
  "sofa bed": "sofa",
  "large sofa bed": "sofa",
  "l-shaped sofa bed": "sofa",
  "printer cabinet": "media",
  "tall office cabinet": "media",
  "office drawer unit": "officeFiling",
  "filing cabinet": "officeFiling",
  "four-drawer filing cabinet": "officeFiling",
  "lateral filing cabinet": "officeFiling",
  "pinboard": "officePinboard",
  "large pinboard": "officePinboard",
  "small pinboard": "officePinboard",
  "large cork board": "officePinboard",
  "whiteboard": "officeWhiteboard",
  "glass writing board": "officeWhiteboard",
  "folding room divider screen": "officeScreen",
  "open shelving room divider": "officeShelfDivider",
  "planter room divider": "officePlanterDivider",
  "wall shelves": "officeShelves",
  "ladder wall shelf": "officeLadder",
  "floating office shelf": "shelf",
} satisfies Record<string, keyof typeof officeDesigns | "bedroomDesk" | "bedroomSwivel" | "kitchenChair" | "kitchenStool" | "chair" | "sofa" | "media" | "shelf">
