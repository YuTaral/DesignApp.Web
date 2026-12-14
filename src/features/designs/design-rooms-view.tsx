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

/**
 * A design's floors, arranged right here, and its rooms as small cards.
 * @param props.design - The design.
 * @param props.floorId - The floor shown; the first when missing.
 */
export function DesignRoomsView({ design, floorId }: { design: Design; floorId?: string }) {
  const plans = usePlanSummaries(true)
  const floorsQuery = useFloors()
  const navigate = useNavigate()
  // The room whose photos are open, by its key: a card's, or the plan's room on a floor.
  const [open, setOpen] = useState<string | null>(null)

  if (plans.isPending || floorsQuery.isPending) {
    return <Skeleton className="mt-8 h-72 rounded-2xl" />
  }

  const all = floorsQuery.data ?? []
  const rooms = designRooms(design, plans.data ?? [])
  const floorOf = (planId: string | undefined) => all.find((f) => f.designId === design.id && f.rooms.some((room) => room.planId === planId))?.name
  const opened = rooms.find((room) => room.key === open)

  return (
    <>
      <section className="mt-8" aria-label="Floors">
        <FloorSection
          designId={design.id}
          floorId={floorId}
          all={all}
          onShow={(floor) => void navigate({ to: ROUTES.design, params: { designId: design.id }, search: { floor }, replace: true, resetScroll: false })}
          onOpen={setOpen}
        />
      </section>

      <section className="mt-8 space-y-4" aria-label="Rooms">
        <h2 className="text-xl font-semibold tracking-tight">Rooms</h2>
        {rooms.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground" data-design-no-rooms>
            No rooms in this design yet.
          </p>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room, i) => (
              <DesignRoomCard key={room.key} design={design} room={room} number={i + 1} floor={floorOf(room.plan?.id)} order={i} onOpen={() => setOpen(room.key)} />
            ))}
          </ul>
        )}
      </section>

      <DesignRoomDialog room={opened?.photo ?? null} label={opened ? roomLabel(opened, rooms.indexOf(opened) + 1) : ""} onClose={() => setOpen(null)} />
    </>
  )
}
