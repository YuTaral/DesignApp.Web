import { useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import type { Room } from "@/features/rooms/types"
import type { RedesignPrefill } from "./choices"
import { QUERY_KEYS, ROUTES } from "@/lib/constants"

/**
 * Opens a just-uploaded photo's room on the Redesign page, keeping the room the upload returned so it isn't read again.
 * @returns A function taking the new room and, optionally, what to start the choices with.
 */
export function useOpenInRedesign() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return (room: Room, prefill: RedesignPrefill = {}) => {
    queryClient.setQueryData(QUERY_KEYS.room(room.id), room)
    void navigate({ to: ROUTES.redesign, search: { room: room.id, ...prefill } })
  }
}
