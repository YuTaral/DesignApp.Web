import { useAiAvailability } from "@/features/rooms/api"
import { AI_MODE, isEnumValue, type AiMode } from "@/lib/constants"
import { useAiStore } from "@/stores/ai-store"

/**
 * Which AI makes the photos of a room (Development, where the API lets the user choose): the one picked in the
 * Generate photo dialog, else the one the room was built with. A pick the API can't use (the real AI without keys) is
 * ignored.
 * @param plan - The room.
 * @returns The AI in use, how to pick another, and what to send with a photo request (nothing where the API decides).
 */
export function usePhotoAi(plan: { aiMode: string }) {
  const availability = useAiAvailability().data
  const picked = useAiStore((state) => state.picked)
  const choose = useAiStore((state) => state.choose)
  const own: AiMode = isEnumValue(AI_MODE, plan.aiMode) ? plan.aiMode : AI_MODE.Fake
  const usable = picked !== null && (picked !== AI_MODE.Real || availability?.realAvailable) ? picked : null
  const ai = availability?.canChoose && usable ? usable : own

  return { ai, choose, sent: availability?.canChoose ? ai : undefined }
}
