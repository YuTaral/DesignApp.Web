import { useState } from "react"
import { Link, useSearch } from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon, HouseIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { EmptyState } from "@/components/empty-state"
import { Page, PageTitle } from "@/components/page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useOpenPhotoPlan } from "@/features/builder/hooks/use-open-photo-plan"
import { TargetBanner } from "@/features/designs/target-banner"
import { useTargetDesign } from "@/features/designs/use-target-design"
import { useBuildPlanFromLibrary, useLibrary, type LibraryDesign, type LibraryLayout, type LibraryRoom } from "@/features/library/api"
import { useAiAvailability } from "@/features/rooms/api"
import { useAiChoice } from "@/features/upload/use-ai-choice"
import { apiUrl, errorMessage } from "@/lib/api"
import { MESSAGES, ROUTES } from "@/lib/constants"
import { isRepeatClick } from "@/lib/utils"
import { RoomLoader } from "@/components/room-loader"

/** A room whose layouts are being chosen from. */
type Choosing = { house: LibraryDesign; room: LibraryRoom }

/**
 * Route `/library`: the sample houses, one card each with a cover of its rooms; `?house=` shows that house's rooms.
 * Trying a room reads its photo into a 3D plan, as for an uploaded photo, and opens it in the builder; a room with
 * several layouts asks which one first. With `?design=` (Add room on a design's page) the plan's photos go into that
 * design.
 */
export function LibraryPage() {
  const { design: designId, house: houseId } = useSearch({ from: "/library" })
  const { target } = useTargetDesign(designId)
  const library = useLibrary()
  const availability = useAiAvailability().data
  // Where the AI can be chosen (Development), the photo is read with the one picked for uploads.
  const [ai] = useAiChoice(availability)
  const build = useBuildPlanFromLibrary()
  const openPlan = useOpenPhotoPlan()
  const [choosing, setChoosing] = useState<Choosing | null>(null)
  const busy = build.isPending

  const tryLayout = (house: LibraryDesign, room: LibraryRoom, layout: LibraryLayout) => {
    const choice = target ? { designId: target.id } : {}

    build.mutate(
      { designId: house.id, roomId: room.id, layoutId: layout.id, ai: availability?.canChoose ? ai : undefined, choice },
      {
        onSuccess: (outcome) => {
          setChoosing(null)
          openPlan(outcome)
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  const openRoom = (house: LibraryDesign, room: LibraryRoom) => {
    if (room.layouts.length === 1) {
      tryLayout(house, room, room.layouts[0])
    } else {
      setChoosing({ house, room })
    }
  }

  const pendingLayout = build.isPending ? build.variables : undefined
  // An unknown ?house= falls back to the list of houses.
  const opened = library.data?.find((house) => house.id === houseId)

  return (
    <Page>
      <PageTitle
        title="Sample houses"
        description="No photo at hand? Pick a room here: the AI reads its photo into a 3D plan you can rearrange, refurnish and restyle."
      />

      {target && <TargetBanner design={target} what="room" className="mt-6 max-w-2xl" />}
      {pendingLayout && (
        <p className="mt-6 flex max-w-2xl items-center gap-2 text-sm text-muted-foreground" role="status" data-reading-photo>
          <RoomLoader label="Reading the room" className="size-10 shrink-0 text-foreground" />
          Reading the room: the AI is measuring it and placing what it sees on a plan…
        </p>
      )}

      {library.isPending && (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="aspect-[3/2] rounded-2xl" />
          ))}
        </div>
      )}
      {library.isError && (
        <EmptyState
          tone="error"
          icon={TriangleAlertIcon}
          title={MESSAGES.libraryLoadFailed}
          text={errorMessage(library.error)}
          action={
            <Button size="lg" onClick={() => void library.refetch()}>
              Try again
            </Button>
          }
        />
      )}
      {library.data?.length === 0 && (
        <EmptyState icon={HouseIcon} title={MESSAGES.noSampleHouses} text={MESSAGES.noSampleHousesHint} action={null} />
      )}

      {library.data && !opened && (
        <ul className="mt-8 grid gap-5 md:grid-cols-2" aria-label="Sample houses">
          {library.data.map((house) => (
            <li key={house.id}>
              <HouseCard house={house} designId={designId} />
            </li>
          ))}
        </ul>
      )}

      {opened && (
        <>
          <Button variant="ghost" size="sm" className="mt-6 -ml-2" asChild>
            <Link to={ROUTES.library} search={{ design: designId }}>
              <ArrowLeftIcon data-icon="inline-start" />
              All houses
            </Link>
          </Button>
          <HouseSection
            house={opened}
            busy={busy}
            pendingRoom={pendingLayout?.designId === opened.id && !choosing ? pendingLayout.roomId : undefined}
            onOpenRoom={(room) => openRoom(opened, room)}
          />
        </>
      )}

      <LayoutDialog
        choosing={choosing}
        busy={busy}
        pendingLayout={pendingLayout?.layoutId}
        onPick={(layout) => choosing && tryLayout(choosing.house, choosing.room, layout)}
        onClose={() => !busy && setChoosing(null)}
      />
    </Page>
  )
}

/**
 * One sample house in the list: its cover (six of its rooms), name, style and description. Opens the house's rooms.
 * @param props.house - The house.
 * @param props.designId - The design a tried room goes into, if any (kept in the address).
 */
function HouseCard({ house, designId }: { house: LibraryDesign; designId: string | undefined }) {
  const layouts = house.rooms.reduce((count, room) => count + room.layouts.length, 0)

  return (
    <Link
      to={ROUTES.library}
      search={{ design: designId, house: house.id }}
      data-house={house.id}
      className="group block overflow-hidden rounded-2xl border bg-card shadow-soft outline-none transition-all hover:-translate-y-0.5 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="overflow-hidden bg-muted">
        <img
          src={apiUrl(house.coverUrl)}
          alt=""
          loading="lazy"
          decoding="async"
          className="aspect-[2/1] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      </div>
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{house.name}</h2>
          <Badge variant="secondary">{house.style}</Badge>
        </div>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">{house.description}</p>
        <p className="mt-3 flex items-center gap-1 text-sm font-medium text-primary">
          {house.rooms.length} rooms · {layouts} layouts
          <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
        </p>
      </div>
    </Link>
  )
}

/**
 * One sample house: its details and a tile per room (its first layout's photo).
 * @param props.house - The house.
 * @param props.busy - Whether a photo is being read.
 * @param props.pendingRoom - The room being read straight from its tile, if any.
 * @param props.onOpenRoom - Reads a room, or asks for its layout when it has several.
 */
function HouseSection({
  house,
  busy,
  pendingRoom,
  onOpenRoom,
}: {
  house: LibraryDesign
  busy: boolean
  pendingRoom: string | undefined
  onOpenRoom: (room: LibraryRoom) => void
}) {
  return (
    <section className="mt-4" aria-labelledby={`house-${house.id}`}>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 basis-full sm:basis-auto sm:flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <HouseIcon className="size-5 text-primary" aria-hidden />
            <h2 id={`house-${house.id}`} className="text-xl font-semibold">
              {house.name}
            </h2>
            <Badge variant="secondary">{house.style}</Badge>
          </div>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">{house.description}</p>
        </div>
      </div>

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {house.rooms.map((room) => (
          <li key={room.id}>
            <button
              type="button"
              onClick={(event) => !isRepeatClick(event) && onOpenRoom(room)}
              disabled={busy}
              aria-label={`Try the ${room.title.toLowerCase()} of the ${house.name}`}
              data-room={room.id}
              className="group block w-full overflow-hidden rounded-2xl border bg-card text-left shadow-soft outline-none transition-all hover:-translate-y-0.5 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-progress disabled:hover:translate-y-0"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <img
                  src={apiUrl(room.layouts[0].thumbnailUrl)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
                {pendingRoom === room.id && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/50">
                    <RoomLoader label="Reading the room" className="size-20 rounded-2xl bg-card/85 p-2 text-foreground shadow-soft" />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 p-4">
                <span className="min-w-0 flex-1 truncate font-medium">{room.title}</span>
                {room.layouts.length > 1 && <span className="text-xs text-muted-foreground">{room.layouts.length} layouts</span>}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Asks which layout of a room to open.
 * @param props.choosing - The room, or null when closed.
 * @param props.busy - Whether a photo is being read.
 * @param props.pendingLayout - The layout being read, if any.
 * @param props.onPick - Opens a layout.
 * @param props.onClose - Closes the dialog.
 */
function LayoutDialog({
  choosing,
  busy,
  pendingLayout,
  onPick,
  onClose,
}: {
  choosing: Choosing | null
  busy: boolean
  pendingLayout: string | undefined
  onPick: (layout: LibraryLayout) => void
  onClose: () => void
}) {
  return (
    <Dialog open={choosing !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        {choosing && (
          <>
            <DialogHeader>
              <DialogTitle>Choose a layout for the {choosing.room.title.toLowerCase()}</DialogTitle>
              <DialogDescription>The AI reads the one you pick into a 3D plan, which opens in the builder.</DialogDescription>
            </DialogHeader>
            <ul className="grid max-h-[70dvh] gap-3 overflow-y-auto sm:grid-cols-3">
              {choosing.room.layouts.map((layout, i) => (
                <li key={layout.id}>
                  <button
                    type="button"
                    onClick={(event) => !isRepeatClick(event) && onPick(layout)}
                    disabled={busy}
                    aria-label={`Layout ${i + 1}`}
                    data-layout={layout.id}
                    className="group block w-full overflow-hidden rounded-2xl border bg-card text-left shadow-soft outline-none transition-all hover:-translate-y-0.5 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-progress disabled:hover:translate-y-0"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      <img src={apiUrl(layout.thumbnailUrl)} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                      {pendingLayout === layout.id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-background/50">
                          <RoomLoader label="Reading the room" className="size-16 rounded-xl bg-card/85 p-1.5 text-foreground shadow-soft" />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 px-3 py-2">
                      <span className="min-w-0 flex-1 text-sm font-medium">Layout {i + 1}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
