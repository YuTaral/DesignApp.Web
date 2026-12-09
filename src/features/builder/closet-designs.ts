import type { ObjectStyle } from "@/lib/constants"

/** Construction presets for the walk-in closet's own products, five for each kind. */
export const closetDesigns = {
  closetRail: ["PanelClosetRail", "PostClosetRail", "WireClosetRail", "TrackClosetRail", "RollingClosetRail"],
  closetIsland: ["FlatDrawerIsland", "ShakerDrawerIsland", "BarPullIsland", "OpenBayIsland", "LeggedIsland"],
  closetShoes: ["SlantShoeShelves", "CubbyShoeShelves", "SlatShoeShelves", "WireShoeShelves", "RodShoeShelves"],
} satisfies Record<string, ObjectStyle[]>

/** Catalog variant names for the walk-in closet's products. */
export const closetFamilies = {
  "open shelving with a hanging rail": "closetRail",
  "open shelving with two hanging rails": "closetRail",
  "long open shelving with hanging rails": "closetRail",
  "dressing island with drawers": "closetIsland",
  "small dressing island with drawers": "closetIsland",
  "dressing island with drawers and a glass top": "closetIsland",
  "shoe shelving": "closetShoes",
  "tall shoe shelving": "closetShoes",
  "low shoe shelving": "closetShoes",
} as const
