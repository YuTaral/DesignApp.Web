import type { RoomType } from "@/lib/constants"

/** Where a room is on its floor: its top-left corner in centimetres, turned clockwise by 0, 90, 180 or 270 degrees. */
export type FloorPlace = {
  planId: string
  x: number
  y: number
  turn: number
}

/** Built rooms arranged on one plan (mirrors the API's FloorResponse). */
export type Floor = {
  id: string
  /** The design it is a floor of. */
  designId: string
  name: string
  rooms: FloorPlace[]
  /** ISO 8601. */
  createdAt: string
  /** ISO 8601. */
  updatedAt: string
}

/** A room that can be picked for a floor. */
export type PickerRoom = {
  key: string
  /** The built room; null for a design's room that is only a photo. */
  planId: string | null
  name: string
  /** Its size, or that it is only a photo. */
  detail: string
  photoUrl: string | null
  /** Whether its plan has objects, so it has a 3D view worth showing. */
  furnished: boolean
}

/** One built room in the list (mirrors the API's PlanSummaryResponse). Its sizes are in metres. */
export type PlanSummary = {
  id: string
  name: string
  roomType: RoomType
  width: number
  length: number
  items: number
  photos: number
  designId?: string | null
  /** The newest photo made of it; null when it has none. */
  photoUrl?: string | null
  /** ISO 8601. */
  updatedAt: string
}
