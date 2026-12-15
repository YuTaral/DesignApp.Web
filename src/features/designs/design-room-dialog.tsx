import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { RoomPhotos } from "@/features/photos/room-photos"
import { useRoom, useRoomTakes } from "@/features/rooms/api"
import { apiUrl } from "@/lib/api"
import type { DesignRoom } from "./api"
import { t } from "@/lib/i18n"

/**
 * A design's room up close: all its photos, in 3D and as a 360° photo, with the ways on to them.
 * @param props.room - The room's photo set in the design; the dialog is closed while null.
 * @param props.label - The room's name.
 * @param props.onClose - Closes it.
 */
export function DesignRoomDialog({ room, label, onClose }: { room: DesignRoom | null; label: string; onClose: () => void }) {
  return (
    <Dialog open={room !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-4xl" data-design-room-dialog>
        <DialogHeader>
          <DialogTitle className="truncate pr-10">{label}</DialogTitle>
          <DialogDescription className="sr-only">{t("designs.theRoomSPhotos")}</DialogDescription>
        </DialogHeader>
        {room && <RoomLook key={room.roomId} room={room} />}
      </DialogContent>
    </Dialog>
  )
}

/**
 * The photos of {@link DesignRoomDialog}: the room's own alone for one with no other.
 * @param props.room - The room's photo set in the design.
 */
function RoomLook({ room }: { room: DesignRoom }) {
  const details = useRoom(room.roomId)
  const takes = useRoomTakes(room.roomId, Boolean(details.data?.planId))

  if (details.isPending || (details.data?.planId && takes.isPending)) {
    return <Skeleton className="aspect-[4/3] w-full" />
  }

  return details.data && takes.data && takes.data.length > 0 ? (
    <div className="min-w-0 overflow-hidden rounded-xl border" data-design-room-photos>
      <RoomPhotos room={details.data} takes={takes.data} actions={null}>
        <span className="sr-only">{t("designs.photos")}</span>
      </RoomPhotos>
    </div>
  ) : (
    <img src={apiUrl(room.photoUrl)} alt="" className="max-h-[70dvh] w-full rounded-xl bg-muted object-contain" />
  )
}
