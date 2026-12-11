import type { ObjectStyle } from "@/lib/constants"

/** Construction presets for the hallway's own products, five for each kind. */
export const hallwayDesigns = {
  hallShoe: ["LouvreShoe", "FramedShoe", "LeggedShoe", "FlutedShoe", "ShelfShoe"],
  hallTilt: ["BarPullTilt", "LeggedTilt", "DrawerTopTilt", "SlatTilt", "CaneTilt"],
  hallBench: ["SplayedBench", "PanelSideBench", "SlatSeatBench", "MetalBench", "DrawerHallBench"],
  hallHooks: ["BoardHooks", "KnobHooks", "DoubleHooks", "BarHooks", "BlockHooks"],
  hallHookShelf: ["PlankHookShelf", "SlatHookShelf", "CubbyHookShelf", "BracketHookShelf", "MirrorHookShelf"],
  hallPegs: ["RoundPegRail", "KnobPegRail", "SquarePegRail", "ScallopPegRail", "DiscPegRail"],
  hallTree: ["PanelHallTree", "SlatHallTree", "MetalHallTree", "MirrorHallTree", "CubbyHallTree"],
  hallRail: ["TubeClothesRail", "AFrameClothesRail", "ShelfClothesRail", "ArchClothesRail", "DoubleClothesRail"],
  hallPole: ["TripodCoatStand", "DiscCoatStand", "BranchCoatStand", "CurvedCoatStand", "CrossCoatStand"],
  hallUmbrella: ["DrumUmbrella", "WireUmbrella", "SlottedUmbrella", "SquareFrameUmbrella", "RibbedUmbrella"],
  hallCeramic: ["StraightCeramic", "FlaredCeramic", "BandedCeramic", "BellyCeramic", "SquareCeramic"],
} satisfies Record<string, ObjectStyle[]>

/** The hallway's catalog names and the presets each takes: its own, or another room's for the same kind of product. */
export const hallwayFamilies = {
  "shoe cabinet": "hallShoe",
  "tall shoe cabinet": "hallShoe",
  "slim tilt-out shoe cabinet": "hallTilt",
  "entryway bench": "hallBench",
  "entryway bench with a shoe shelf": "hallBench",
  "cushioned entryway bench": "hallBench",
  "coat hook rail": "hallHooks",
  "coat hooks with a shelf above": "hallHookShelf",
  "wooden peg rail": "hallPegs",
  "hall tree with a seat and hooks": "hallTree",
  "clothes rail": "hallRail",
  "coat stand": "hallPole",
  "umbrella stand": "hallUmbrella",
  "tall woven basket": "basket",
  "ceramic umbrella stand": "hallCeramic",
  "long runner rug": "rug",
  "door mat": "rug",
} satisfies Record<string, keyof typeof hallwayDesigns | "basket" | "rug">
