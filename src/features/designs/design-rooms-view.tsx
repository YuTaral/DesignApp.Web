import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { Skeleton } from "@/components/ui/skeleton"
import { useFloors, usePlanSummaries } from "@/features/floors/api"
import { FloorSection } from "@/features/floors/floor-section"
import { ROUTES } from "@/lib/constants"
import type { Design } from "./api"
import { DesignRoomCard } from "./design-room-card"
import { DesignRoomDialog } from "./design-room-dialog"
import { designRooms, roomLabel } from "./rooms"
import { t } from "@/lib/i18n"

/**
 * A design's floors, arranged right here, and the photos of the room chosen on the floor (and of rooms on no floor), as small cards.
 * @param props.design - The design.
 * @param props.floorId - The floor shown; the first when missing.
 */
export function DesignRoomsView({ design, floorId }: { design: Design; floorId?: string }) {
  const plans = usePlanSummaries(true)
  const floorsQuery = useFloors()
  const navigate = useNavigate()
  // The room whose photos are open, by its key: a card's, or the plan's room on a floor.
  const [open, setOpen] = useState<string | null>(null)
  // The room chosen on the floor: only its photos are shown below.
  const [chosen, setChosen] = useState<string | null>(null)

  if (plans.isPending || floorsQuery.isPending) {
    return <Skeleton className="mt-8 h-72 rounded-2xl" />
  }

  const all = floorsQuery.data ?? []
  const rooms = designRooms(design, plans.data ?? [])
  const floorOf = (planId: string | undefined) => all.find((f) => f.designId === design.id && f.rooms.some((room) => room.planId === planId))?.name
  const opened = rooms.find((room) => room.key === open)
  // A room on no floor can't be chosen there, so its photos are always shown.
  const shown = rooms.filter((room) => room.key === chosen || floorOf(room.plan?.id) === undefined)

  return (
    <>
      <section className="mt-8" aria-label={t("designs.floors")}>
        <FloorSection
          designId={design.id}
          floorId={floorId}
          all={all}
          onShow={(floor) => void navigate({ to: ROUTES.design, params: { designId: design.id }, search: { floor }, replace: true, resetScroll: false })}
          onOpen={setOpen}
          onChoose={setChosen}
        />
      </section>

      <section className="mt-8 space-y-4" aria-label={t("designs.rooms")}>
        <h2 className="text-xl font-semibold tracking-tight">{t("designs.rooms")}</h2>
        {shown.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground" data-design-no-rooms>
            {chosen ? t("designs.noPhotosOfRoom") : t("designs.chooseARoomPhotos")}
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((room) => (
              <DesignRoomCard key={room.key} design={design} room={room} number={rooms.indexOf(room) + 1} floor={floorOf(room.plan?.id)} order={0} onOpen={() => setOpen(room.key)} />
            ))}
          </ul>
        )}
      </section>

      <DesignRoomDialog room={opened?.photo ?? null} label={opened ? roomLabel(opened, rooms.indexOf(opened) + 1) : ""} onClose={() => setOpen(null)} />
    </>
  )
}
