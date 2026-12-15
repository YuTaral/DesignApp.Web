import type { CSSProperties } from "react"

import { Badge } from "@/components/ui/badge"
import { ROOM_TYPE_HUE, ROOM_TYPE_NAMES, type RoomType } from "@/lib/constants"

/**
 * A room type's name as a soft label in its own colour.
 * @param props.type - The room type.
 */
export function RoomTypeBadge({ type }: { type: RoomType }) {
  return (
    <Badge variant="ghost" className="room-tone hover:bg-[unset]" style={{ "--hue": ROOM_TYPE_HUE[type] } as CSSProperties}>
      {ROOM_TYPE_NAMES[type]}
    </Badge>
  )
}

/**
 * A small dot in a room type's colour, to mark its row in a list.
 * @param props.type - The room type.
 */
export function RoomTypeDot({ type }: { type: RoomType }) {
  return <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: `oklch(0.68 0.13 ${ROOM_TYPE_HUE[type]})` }} />
}
