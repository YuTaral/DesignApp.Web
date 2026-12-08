import type { ObjectStyle } from "@/lib/constants"

/** Construction choices for the dining room products with their own geometry. */
export const diningDesigns = {
  diningDisplay: ["FramedGlassDisplay", "MetalGlassDisplay", "OpenDisplay", "ArchedDisplay", "ReededGlassDisplay"],
  diningHutch: ["GlazedHutch", "PlateRackHutch", "ArchedHutch", "CrossBarHutch", "OpenShelfHutch"],
  diningBar: ["FlapBar", "GlassDoorBar", "ReededBar", "OpenShelfBar", "ArchedBar"],
  diningWine: ["CubbyWineRack", "LatticeWineRack", "LayeredWineRack", "GlassDoorWineRack", "DrawerWineRack"],
  diningHighChair: ["TrayHighChair", "StepHighChair", "SlattedHighChair", "PedestalHighChair", "FoldingHighChair"],
  diningStand: ["TripodPlantStand", "FramePlantStand", "ColumnPlantStand", "BlockPlantStand", "RingPlantStand"],
} satisfies Record<string, ObjectStyle[]>

/** Dining room variants with their own or a shared construction model. */
export const diningFamilies = {
  "dining table": "kitchenTable",
  "eight-seat dining table": "kitchenTable",
  "oval dining table": "kitchenTable",
  "round dining table": "kitchenTable",
  "small round table": "kitchenTable",
  "large round table": "kitchenTable",
  "dining chair": "kitchenChair",
  "upholstered dining chair": "kitchenChair",
  "bench": "kitchenBench",
  "long bench": "kitchenBench",
  "upholstered dining bench": "kitchenBench",
  "dining settee": "sofa",
  "upholstered banquette seat": "sofa",
  "corner banquette seat": "sofa",
  "bar cart": "kitchenTrolley",
  "wide bar cart": "kitchenTrolley",
  "drinks trolley": "kitchenTrolley",
  "buffet cabinet": "media",
  "low buffet cabinet": "media",
  "display cabinet": "diningDisplay",
  "wide display cabinet": "diningDisplay",
  "low display cabinet": "diningDisplay",
  "buffet with a hutch": "diningHutch",
  "bar cabinet": "diningBar",
  "drinks cabinet": "diningBar",
  "wine rack cabinet": "diningWine",
  "child's high chair": "diningHighChair",
  "wooden high chair": "diningHighChair",
  "booster seat on a chair": "diningHighChair",
  "plant on a stand": "diningStand",
  "tiered plant stand": "diningStand",
  "plant on a pedestal": "diningStand",
} satisfies Record<string, keyof typeof diningDesigns | "kitchenTable" | "kitchenChair" | "kitchenBench" | "kitchenTrolley" | "sofa" | "media">
