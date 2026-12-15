import { useState } from "react"
import { XIcon } from "lucide-react"
import { toast } from "sonner"

import { Reveal } from "@/components/reveal"
import { Button } from "@/components/ui/button"
import { BuildFromPhotoButton } from "@/features/builder/photo/build-from-photo"
import { apiUrl, errorMessage } from "@/lib/api"
import { LIMITS, MESSAGES } from "@/lib/constants"
import { useRemoveDesignRoom, type Design } from "./api"
import { ConfirmDialog } from "./components"
import { latestPhotos, roomLabel, type GroupedRoom } from "./rooms"
import { t } from "@/lib/i18n"

/**
 * One room of a design, small: its latest photo, its name and its floor. Its photo opens all of them. It can be removed
 * unless it is the design's only one.
 * @param props.design - The design.
 * @param props.room - The room.
 * @param props.number - Its place in the design, from 1, naming a photo alone.
 * @param props.floor - The name of the floor it is on.
 * @param props.order - Its place on the page, from 0, staggering its appearance.
 * @param props.onOpen - Shows its photos.
 */
export function DesignRoomCard({
  design,
  room: grouped,
  number,
  floor,
  order,
  onOpen,
}: {
  design: Design
  room: GroupedRoom
  number: number
  floor?: string
  order: number
  onOpen: () => void
}) {
  const room = grouped.photo
  const label = roomLabel(grouped, number)
  const remove = useRemoveDesignRoom()
  const [confirming, setConfirming] = useState(false)
  const only = latestPhotos(design).length === 1
  // The plan's photos go into this design while it has room for them.
  const choice = design.rooms.length < LIMITS.design.rooms ? { designId: design.id } : {}

  return (
    <Reveal as="li" delay={(order % 3) * 0.06} data-design-room={room.planId ?? room.roomId} className="group relative overflow-hidden rounded-2xl border bg-card shadow-soft transition-colors hover:border-primary/60">
      <button type="button" className="block w-full text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset" aria-label={t("designs.photosOf", { label })} onClick={onOpen} data-open-design-room>
        <img src={apiUrl(room.photoUrl)} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full bg-muted object-cover" />
      </button>
      <div className="flex items-center gap-2 p-3">
        <p className="min-w-0 flex-1">
          <span className="block truncate font-medium">{label}</span>
          <span className="block truncate text-xs text-muted-foreground">{floor ?? t("designs.notOnFloor")}</span>
        </p>
        {!room.planId && <BuildFromPhotoButton roomId={room.roomId} choice={choice} />}
      </div>
      <Button
        variant="destructive"
        size="icon-sm"
        className="absolute top-2 right-2 shadow-soft"
        aria-label={t("designs.remove", { label })}
        title={only ? MESSAGES.lastRoom : t("designs.remove", { label })}
        disabled={only}
        onClick={() => setConfirming(true)}
      >
        <XIcon />
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={MESSAGES.removeRoomTitle(label)}
        text={MESSAGES.removeRoomText}
        action={t("designs.removeRoom")}
        pending={remove.isPending}
        onConfirm={() => {
          remove.mutate(
            { designId: design.id, roomId: room.roomId },
            {
              onSuccess: () => {
                setConfirming(false)
                toast.success(MESSAGES.roomRemoved)
              },
              onError: (error) => toast.error(errorMessage(error)),
            },
          )
        }}
      />
    </Reveal>
  )
}
