import type { Design } from "@/features/designs/api"
import { designRooms } from "@/features/designs/rooms"
import { ROOM_TYPE_NAMES } from "@/lib/constants"
import { t } from "@/lib/i18n"
import type { PickerRoom, PlanSummary } from "./types"

/**
 * A room as a choice.
 * @param key - What tells it apart.
 * @param plan - The built room; missing for a photo alone.
 * @param photoUrl - Its latest photo.
 * @param index - Its place in its list, for a photo's name.
 */
function choice(key: string, plan: PlanSummary | undefined, photoUrl: string | null, index: number): PickerRoom {
  return {
    key,
    planId: plan?.id ?? null,
    name: plan ? plan.name || ROOM_TYPE_NAMES[plan.roomType] : t("floors.roomN", { n: index + 1 }),
    detail: plan ? `${plan.width} × ${plan.length} ${t("unit.m")}` : t("floors.photoOnly"),
    photoUrl,
    furnished: (plan?.items ?? 0) > 0,
  }
}

/**
 * What can be picked for a floor of a design, of the rooms with a photo: its own, and those in no design.
 * @param design - The floor's design.
 * @param designs - All of the account's designs.
 * @param plans - Every built room.
 * @param words - Only rooms whose name has these words; empty for all.
 */
export function pickerRooms(design: Design, designs: Design[], plans: PlanSummary[], words: string) {
  const taken = new Set(designs.flatMap((d) => d.rooms.map((room) => room.planId)))
  const wanted = words.trim().toLowerCase()
  const has = (room: PickerRoom) => room.name.toLowerCase().includes(wanted)
  const loose = plans.filter((plan) => plan.photos > 0 && !taken.has(plan.id) && !designs.some((d) => d.id === plan.designId))

  return {
    own: designRooms(design, plans)
      .map(({ key, plan, photo }, i) => choice(key, plan, photo.photoUrl, i))
      .filter(has),
    loose: loose.map((plan, i) => choice(plan.id, plan, plan.photoUrl ?? null, i)).filter(has),
  }
}
