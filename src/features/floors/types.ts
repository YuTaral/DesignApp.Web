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
  name: string
  rooms: FloorPlace[]
  /** ISO 8601. */
  createdAt: string
  /** ISO 8601. */
  updatedAt: string
}

/** A room that can be picked for a floor: a design's room, or a built room that is in no design. */
export type PickerRoom = {
  key: string
  /** The built room; null for a design's room that is only a photo. */
  planId: string | null
  name: string
  /** Its place in the design and its size. */
  detail: string
  photoUrl: string | null
  /** Whether its plan has objects, so it has a 3D view worth showing. */
  furnished: boolean
}

/** A design, or the built rooms in none, with its rooms. */
export type PickerGroup = {
  id: string
  name: string
  rooms: PickerRoom[]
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
