import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { chooseRoomTake } from "@/features/rooms/api"
import type { PhotoTake } from "@/features/rooms/types"
import { errorMessage } from "@/lib/api"
import { MESSAGES, QUERY_KEYS } from "@/lib/constants"

/**
 * Makes a photo the room's photo (the one its designs and lists show), keeping the room and the designs up to date.
 * @param roomId - The room.
 * @param shown - The photo shown, which is the one chosen.
 * @returns Whether it is being chosen, and the function that chooses it.
 */
export function useChooseTake(roomId: string, shown: PhotoTake | undefined) {
  const queryClient = useQueryClient()
  const [choosing, setChoosing] = useState(false)

  /** Makes the photo shown the room's photo. */
  const choose = async () => {
    if (!shown) {
      return
    }

    setChoosing(true)

    try {
      const chosen = await chooseRoomTake(roomId, shown.id)

      queryClient.setQueryData(QUERY_KEYS.room(roomId), chosen)
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs })
      toast.success(MESSAGES.roomPhotoChosen)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setChoosing(false)
    }
  }

  return { choosing, choose }
}
