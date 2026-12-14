import { useState } from "react"
import { BoxIcon, SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useDesigns } from "@/features/designs/api"
import { usePlanSummaries } from "./api"
import { pickerRooms } from "./picker-rooms"
import { RoomPreview } from "./room-preview"
import type { Floor, PickerRoom } from "./types"

/** A row of the lists: a picture, two lines and a hover. */
const ROW =
  "group flex w-full items-center gap-3 rounded-xl border p-2 text-left text-sm outline-none transition-all hover:border-primary/60 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:ring-1 aria-pressed:ring-primary motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"

/**
 * Picks a room built earlier for a floor: one of its design's, or one in no design, seen as its photo or in 3D; or
 * searched for by name.
 * @param props.open - Whether it is shown.
 * @param props.onOpenChange - Shows or hides it.
 * @param props.designId - The floor's design.
 * @param props.floorId - The floor the room goes on.
 * @param props.floors - Every floor, to mark the rooms already on one.
 * @param props.onPick - Takes the chosen room's plan.
 */
export function AddBuiltRoomDialog({
  open,
  onOpenChange,
  designId,
  floorId,
  floors,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  designId: string
  floorId: string
  floors: Floor[]
  onPick: (planId: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto scroll-pb-20 sm:max-w-4xl" data-add-built-room-dialog>
        <DialogHeader>
          <DialogTitle>Add a built room</DialogTitle>
          <DialogDescription>Rooms with a photo: this design’s, and those in no design yet.</DialogDescription>
        </DialogHeader>
        {open && <RoomPicker designId={designId} floorId={floorId} floors={floors} onPick={onPick} />}
      </DialogContent>
    </Dialog>
  )
}

/**
 * The search, lists, preview and Add button of {@link AddBuiltRoomDialog}.
 * @param props.designId - The floor's design.
 * @param props.floorId - The floor the room goes on.
 * @param props.floors - Every floor.
 * @param props.onPick - Takes the chosen room's plan.
 */
function RoomPicker({ designId, floorId, floors, onPick }: { designId: string; floorId: string; floors: Floor[]; onPick: (planId: string) => void }) {
  const designs = useDesigns(true)
  const plans = usePlanSummaries(true)
  const [words, setWords] = useState("")
  const [picked, setPicked] = useState<PickerRoom | null>(null)

  if (plans.isError || designs.isError) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Your rooms couldn&apos;t be loaded. Close this and try again.
      </p>
    )
  }

  const design = designs.data?.find((d) => d.id === designId)

  if (!design || !designs.data || plans.isPending) {
    return <Skeleton className="h-64" />
  }

  const { own, loose } = pickerRooms(design, designs.data, plans.data, words)
  const taken = picked?.planId ? floors.find((floor) => floor.rooms.some((room) => room.planId === picked.planId)) : undefined
  const blocked = !picked
    ? null
    : !picked.planId
      ? "This room has no 3D plan, so it can't go on a floor."
      : taken
        ? taken.id === floorId
          ? "This room is on the floor already."
          : `This room is on ${taken.name}. Take it off there first.`
        : null

  /** A heading and the rows of some rooms; nothing for none. */
  const list = (title: string, rooms: PickerRoom[]) =>
    rooms.length > 0 && (
      <section className="space-y-2">
        <h3 className="font-sans text-xs font-medium tracking-normal text-muted-foreground">{title}</h3>
        <ul className="space-y-2">
          {rooms.map((room) => (
            <li key={room.key}>
              <button type="button" className={ROW} aria-pressed={picked?.key === room.key} onClick={() => setPicked(room)} data-built-room={room.planId ?? ""}>
                <Thumbnail url={room.photoUrl} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{room.name}</span>
                  <span className="block truncate text-xs text-muted-foreground tabular-nums">{room.detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    )

  return (
    <>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input aria-label="Search rooms" className="pl-9" placeholder="Search by name" value={words} onChange={(event) => setWords(event.target.value)} data-picker-search />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="max-h-[22rem] min-h-40 space-y-4 overflow-y-auto p-1">
          {own.length + loose.length === 0 && (
            <p className="text-sm text-muted-foreground" data-picker-nothing>
              {words.trim() ? "No room has that name." : "There is no room with a photo to add yet."}
            </p>
          )}
          {list(design.name, own)}
          {list("Not in a design", loose)}
        </div>
        <div className="order-first min-w-0 md:order-none">
          {picked ? (
            <RoomPreview key={picked.key} room={picked} />
          ) : (
            <p className="hidden min-h-40 place-items-center rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground md:grid">
              Choose a room to see it here.
            </p>
          )}
        </div>
      </div>

      <DialogFooter pinned className="sm:items-center">
        {blocked && (
          <p className="text-sm text-muted-foreground sm:mr-auto" data-picker-blocked>
            {blocked}
          </p>
        )}
        <Button once disabled={!picked?.planId || blocked !== null} onClick={() => onPick(picked!.planId!)} data-picker-add>
          Add to floor
        </Button>
      </DialogFooter>
    </>
  )
}

/**
 * A small picture of a room or design; a box icon without one.
 * @param props.url - The photo.
 */
function Thumbnail({ url }: { url: string | null }) {
  return url ? (
    <img src={url} alt="" loading="lazy" decoding="async" className="size-12 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground" aria-hidden>
      <BoxIcon className="size-5" />
    </span>
  )
}
