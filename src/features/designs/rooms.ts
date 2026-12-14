import type { PlanSummary } from "@/features/floors/types"
import { ROOM_TYPE_NAMES } from "@/lib/constants"
import type { Design, DesignRoom } from "./api"

/** One room of a design: its latest photo set, and the built room it is of. */
export type GroupedRoom = {
  key: string
  /** The built room; missing for a photo alone, or one whose built room was deleted. */
  plan?: PlanSummary
  /** The design's latest photo set of it. */
  photo: DesignRoom
}

/**
 * A design's photo sets, the latest one of each room.
 * @param design - The design.
 */
export function latestPhotos(design: Design): DesignRoom[] {
  return [...new Map(design.rooms.map((room) => [room.planId ?? room.roomId, room])).values()]
}

/**
 * A design's rooms: those with a photo in it. A built room not photographed yet is not one.
 * @param design - The design.
 * @param plans - The account's built rooms.
 */
export function designRooms(design: Design, plans: PlanSummary[]): GroupedRoom[] {
  const byId = new Map(plans.map((plan) => [plan.id, plan]))

  return latestPhotos(design).map((photo) => ({ key: photo.planId ?? photo.roomId, plan: photo.planId ? byId.get(photo.planId) : undefined, photo }))
}

/**
 * A room's name: its built room's, else its type, else its number.
 * @param room - The room.
 * @param number - Its place in the design, from 1.
 */
export function roomLabel(room: GroupedRoom, number: number) {
  return room.plan ? room.plan.name || ROOM_TYPE_NAMES[room.plan.roomType] : `Room ${number}`
}
