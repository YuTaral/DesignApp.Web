import { FLOOR_TYPE, type FloorType, type RoomType } from "@/lib/constants"

/** Oslo-inspired rooms in metres. The open living/dining footprint is split into two independent plans. */
const dimensions: Record<RoomType, [width: number, length: number, height: number]> = {
  LivingRoom: [4.4, 5.4, 2.7],
  Bedroom: [5.3, 4.2, 2.6],
  Kitchen: [4.8, 4.3, 2.7],
  Bathroom: [3.4, 2.8, 2.6],
  DiningRoom: [3.6, 5.4, 2.7],
  HomeOffice: [3, 2.9, 2.6],
  KidsRoom: [4, 3, 2.6],
  Hallway: [1.6, 5.2, 2.6],
  Laundry: [3.2, 2.2, 2.6],
  WalkInCloset: [2.4, 3, 2.6],
}

type Floor = { type: FloorType; color: string }
const limestone: Floor = { type: FLOOR_TYPE.Tiles, color: "#E8E2D6" }
const graphite: Floor = { type: FLOOR_TYPE.Tiles, color: "#5A5A5A" }
const wool: Floor = { type: FLOOR_TYPE.Carpet, color: "#C8C8C8" }
const floors: Partial<Record<RoomType, Floor>> = {
  Bathroom: graphite, Laundry: graphite, Bedroom: wool, KidsRoom: wool, WalkInCloset: wool,
}

export type RoomMeasurements = { width: number; length: number; height: number }

/** Only user-entered measurements follow a room type change. Untouched fields use the new room's defaults. */
export function starterRoom(type: RoomType, edits: Partial<RoomMeasurements> = {}) {
  const [width, length, height] = dimensions[type]

  return { walls: { width, length, height, ...edits }, floor: floors[type] ?? limestone }
}
