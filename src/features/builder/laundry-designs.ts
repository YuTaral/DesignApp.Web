import type { ObjectStyle } from "@/lib/constants"

/** Construction presets for the laundry's own products, five for each kind. */
export const laundryDesigns = {
  laundryShelves: ["PanelLaundryShelves", "SlatLaundryShelves", "MetalLaundryShelves", "WireLaundryShelves", "LadderLaundryShelves"],
  laundryWallAirer: ["ConcertinaAirer", "FrameAirer", "LadderWallAirer", "RetractLineAirer", "FanAirer"],
  laundryFloorAirer: ["WingedAirer", "TowerAirer", "AFrameAirer", "FlatTopAirer", "ScissorAirer"],
  laundryPulley: ["ArchEndPulley", "FlatEndPulley", "TubePulley", "TwoTierPulley", "OvalPulley"],
  laundryBoard: ["XLegBoard", "TBaseBoard", "WoodLegBoard", "ShelfBoard", "IronRestBoard"],
  laundryBoardCabinet: ["FlatDoorBoard", "ShakerDoorBoard", "MirrorDoorBoard", "SlatDoorBoard", "OpenNicheBoard"],
} satisfies Record<string, ObjectStyle[]>

/** Catalog variant names for the laundry's products; its sinks take the kitchen sink's taps and drainboard. */
export const laundryFamilies = {
  "utility base cabinet with a deep sink and tap": "kitchenSink",
  "utility base cabinet with a wide deep sink and tap": "kitchenSink",
  "base cabinet with a ceramic belfast sink": "kitchenSink",
  "pull-down wall drying rack": "laundryWallAirer",
  "folding clothes airer": "laundryFloorAirer",
  "ceiling-hung pulley airer": "laundryPulley",
  "ironing board": "laundryBoard",
  "compact ironing board": "laundryBoard",
  "fold-down wall ironing board cabinet": "laundryBoardCabinet",
  "open laundry shelving": "laundryShelves",
  "wide open laundry shelving": "laundryShelves",
  "low open shelving": "laundryShelves",
} as const
