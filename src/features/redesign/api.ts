import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { PhotoTake } from "@/features/rooms/types"
import { sendJson } from "@/lib/api"
import { API, QUERY_KEYS, type PhotoStyle, type RoomType } from "@/lib/constants"

/** What a redesign asks for (mirrors the API's RedesignRequest). */
export type RedesignRequest = {
  /** The photo to start from; missing for the photo as uploaded. */
  takeId?: string
  roomType: RoomType
  style?: PhotoStyle
  /** Four comma-separated colors. */
  palette?: string
  instructions: string
  /** How the new photo is described in the room's photos. */
  note: string
}

/**
 * Has the room's AI redesign its photo. The first redesign also makes the uploaded photo the first of the room's
 * photos, so the room and its photos are read again.
 * @param roomId - The room.
 */
export function useRedesign(roomId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: RedesignRequest) => {
      return sendJson<PhotoTake>("POST", API.roomRedesign(roomId), request)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.room(roomId) })
    },
  })
}
