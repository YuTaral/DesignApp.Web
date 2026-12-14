import type { Design } from "@/features/designs/api"
import { ROOM_TYPE_NAMES } from "@/lib/constants"
import type { PickerGroup, PickerRoom, PlanSummary } from "./types"

/** The group of built rooms that are in no design. */
export const NO_DESIGN = "none"

/**
 * A built room's size, in words.
 * @param plan - The room.
 */
function size(plan: PlanSummary) {
  return `${plan.width} × ${plan.length} m`
}

/**
 * What can be picked for a floor: each design with its rooms, then the built rooms that are in no design.
 * @param designs - The account's designs.
 * @param plans - Every built room.
 */
export function pickerGroups(designs: Design[], plans: PlanSummary[]): PickerGroup[] {
  const byId = new Map(plans.map((plan) => [plan.id, plan]))
  const used = new Set<string>()
  const groups = designs.map((design) => ({
    id: design.id,
    name: design.name,
    rooms: design.rooms.map((room, index): PickerRoom => {
      const plan = room.planId ? byId.get(room.planId) : undefined

      if (plan) {
        used.add(plan.id)
      }

      return {
        key: room.roomId,
        planId: plan?.id ?? null,
        name: plan ? plan.name || ROOM_TYPE_NAMES[plan.roomType] : `Room ${index + 1}`,
        detail: plan ? `Room ${index + 1} · ${size(plan)}` : "Photo only",
        photoUrl: room.photoUrl,
        furnished: (plan?.items ?? 0) > 0,
      }
    }),
  }))
  const loose = plans
    .filter((plan) => !used.has(plan.id))
    .map((plan): PickerRoom => ({
      key: plan.id,
      planId: plan.id,
      name: plan.name || ROOM_TYPE_NAMES[plan.roomType],
      detail: size(plan),
      photoUrl: plan.photoUrl ?? null,
      furnished: plan.items > 0,
    }))

  return loose.length > 0 ? [...groups, { id: NO_DESIGN, name: "Not in a design", rooms: loose }] : groups
}

/**
 * The designs and rooms whose name has the words searched for; a room also matches on its design's name.
 * @param groups - What can be picked.
 * @param words - The search, not empty.
 */
export function searchGroups(groups: PickerGroup[], words: string) {
  const wanted = words.trim().toLowerCase()
  const has = (text: string) => text.toLowerCase().includes(wanted)

  return {
    designs: groups.filter((group) => has(group.name)),
    rooms: groups.flatMap((group) => group.rooms.filter((room) => has(room.name)).map((room) => ({ ...room, detail: `${group.name} · ${room.detail}` }))),
  }
}
