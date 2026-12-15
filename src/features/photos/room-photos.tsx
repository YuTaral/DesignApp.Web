import { useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { WandSparklesIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SwapIn } from "@/components/swap-in"
import { usePlan } from "@/features/builder/api"
import { useSetRoomPublic } from "@/features/gallery/api"
import { ShareToggle } from "@/features/gallery/share-toggle"
import { PlanPreview } from "@/features/builder/views/plan-preview"
import type { PhotoTake, Room } from "@/features/rooms/types"
import { ROUTES } from "@/lib/constants"
import { PanoramaViewer } from "./panorama-viewer"
import { PhotoViewer } from "./photo-viewer"
import { RoomViewSwitch, type RoomView } from "./room-view-switch"
import { t } from "@/lib/i18n"

/**
 * All the photos of a room made in the room builder, shown in its card on a design's page: at the top the room's name,
 * Edit (the photo page, to change or choose the photos), and the card's own buttons; then the room's
 * photo first, large, with arrows to switch, and all of them as small pictures. A switch shows the room in 3D instead,
 * as it was last saved, with a way into the room builder to change it, or its 360° photo to look around and save views of.
 * A room the AI furnished (Automatic) has no 3D to show: its saved plan holds no objects.
 * @param props.room - The room.
 * @param props.takes - Its photos; at least one.
 * @param props.actions - The card's own buttons (remove), after the links.
 * @param props.children - What the card says about the room (its name), beside the links.
 */
export function RoomPhotos({
  room,
  takes,
  actions,
  children,
}: {
  room: Room
  takes: PhotoTake[]
  actions?: ReactNode
  children: ReactNode
}) {
  const [shownId, setShownId] = useState<string | null>(null)
  const [view, setView] = useState<RoomView>("photos")
  const plan = usePlan(room.planId ?? undefined)
  const setPublic = useSetRoomPublic()
  // Only a plan with objects: an automatic room's furniture exists just in its photos.
  const has3d = (plan.data?.items.length ?? 0) > 0
  const views: RoomView[] = ["photos", ...(has3d ? (["3d"] as const) : []), ...(room.panorama ? (["360"] as const) : [])]
  const index = Math.max(0, takes.findIndex((t) => t.id === (shownId ?? room.chosenTakeId)))
  const show = (position: number) => {
    setShownId(takes[position]?.id ?? null)
  }

  return (
    <div data-room-photos>
      {/* The same side padding as the photos below, so the room's name lines up with the photo's caption. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 px-3 pt-4 pb-3">
        {/* At least this wide, so on a phone the links wrap under it rather than squeeze the room's name. */}
        <div className="flex min-w-48 flex-1 items-center gap-2">{children}</div>
        {/* Beside the room's name on a phone (the links wrap under both), after the links from tablet width up. */}
        {actions && <div className="flex gap-2 sm:order-last">{actions}</div>}
        <div className="flex flex-wrap items-center gap-2">
          {views.length > 1 && <RoomViewSwitch value={view} options={views} onPick={setView} />}
          <ShareToggle
            isPublic={room.isPublic}
            subject="room"
            explains={t("gallery.explainsRoom")}
            pending={setPublic.isPending}
            onChange={(isPublic) => setPublic.mutateAsync({ id: room.id, isPublic })}
            size="sm"
            className="h-[2.125rem] rounded-xl px-3"
          />
          {/* Both buttons as tall as the view switch beside them, all on one centre line. */}
          <Button variant="outline" size="sm" className="h-[2.125rem] rounded-xl px-3" asChild>
            <Link to={ROUTES.photos} params={{ roomId: room.id }} data-room-photos-page>
              <WandSparklesIcon data-icon="inline-start" />
              {t("photos.edit")}
            </Link>
          </Button>
        </div>
      </div>
      <SwapIn swapKey={view} className="px-3 pb-3">
        {room.planId && view === "3d" ? (
          <PlanPreview planId={room.planId} />
        ) : room.panorama && view === "360" ? (
          <PanoramaViewer roomId={room.id} panorama={room.panorama} />
        ) : (
          <PhotoViewer takes={takes} shown={index} onShow={show} keys="focus" imageClassName="max-h-[60dvh]" archiveName={plan.data?.name || undefined}>
            {takes[index].id === room.chosenTakeId && <Badge variant="secondary">{t("photos.roomAposSPhoto")}</Badge>}
          </PhotoViewer>
        )}
      </SwapIn>
    </div>
  )
}
