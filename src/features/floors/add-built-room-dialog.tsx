import { useState } from "react"
import { ArrowLeftIcon, BoxIcon, ChevronRightIcon, SearchIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccount } from "@/features/account/api"
import { useDesigns } from "@/features/designs/api"
import { usePlanSummaries } from "./api"
import { NO_DESIGN, pickerGroups, searchGroups } from "./picker-rooms"
import { RoomPreview } from "./room-preview"
import type { Floor, PickerGroup, PickerRoom } from "./types"

/** A row of the lists: a picture, two lines and a hover. */
const ROW =
  "group flex w-full items-center gap-3 rounded-xl border p-2 text-left text-sm outline-none transition-all hover:border-primary/60 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:ring-1 aria-pressed:ring-primary motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"

/**
 * Picks a room built earlier for a floor: a design, then one of its rooms, seen as its photo or in 3D; or searched for by
 * name. Built rooms in no design are listed together.
 * @param props.open - Whether it is shown.
 * @param props.onOpenChange - Shows or hides it.
 * @param props.floorId - The floor the room goes on.
 * @param props.floors - Every floor, to mark the rooms already on one.
 * @param props.onPick - Takes the chosen room's plan.
 */
export function AddBuiltRoomDialog({
  open,
  onOpenChange,
  floorId,
  floors,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  floorId: string
  floors: Floor[]
  onPick: (planId: string) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto scroll-pb-20 sm:max-w-4xl" data-add-built-room-dialog>
        <DialogHeader>
          <DialogTitle>Add a built room</DialogTitle>
          <DialogDescription>Choose a design, then one of its rooms.</DialogDescription>
        </DialogHeader>
        {open && <RoomPicker floorId={floorId} floors={floors} onPick={onPick} />}
      </DialogContent>
    </Dialog>
  )
}

/**
 * The search, lists, preview and Add button of {@link AddBuiltRoomDialog}.
 * @param props.floorId - The floor the room goes on.
 * @param props.floors - Every floor.
 * @param props.onPick - Takes the chosen room's plan.
 */
function RoomPicker({ floorId, floors, onPick }: { floorId: string; floors: Floor[]; onPick: (planId: string) => void }) {
  const account = useAccount().data
  const signedIn = account?.signedIn === true
  const designs = useDesigns(signedIn)
  const plans = usePlanSummaries(true)
  const [words, setWords] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)
  const [picked, setPicked] = useState<PickerRoom | null>(null)

  if (plans.isError || (signedIn && designs.isError)) {
    return (
      <p className="text-sm text-destructive" role="alert">
        Your rooms couldn&apos;t be loaded. Close this and try again.
      </p>
    )
  }

  if (!account || plans.isPending || (signedIn && designs.isPending)) {
    return <Skeleton className="h-64" />
  }

  const groups = pickerGroups(designs.data ?? [], plans.data)
  // Without any design (a guest) there is nothing to choose first.
  const shown = groups.find((group) => group.id === openId) ?? (groups.length === 1 && groups[0].id === NO_DESIGN ? groups[0] : undefined)
  const found = words.trim() ? searchGroups(groups, words) : null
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

  /** Opens a design's rooms, showing its first. */
  const openGroup = (group: PickerGroup) => {
    setOpenId(group.id)
    setPicked(group.rooms[0] ?? null)
    setWords("")
  }

  /** The rows of some rooms. */
  const roomRows = (rooms: PickerRoom[]) =>
    rooms.map((room) => (
      <li key={room.key}>
        <button type="button" className={ROW} aria-pressed={picked?.key === room.key} onClick={() => setPicked(room)} data-built-room={room.planId ?? ""}>
          <Thumbnail url={room.photoUrl} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{room.name}</span>
            <span className="block truncate text-xs text-muted-foreground tabular-nums">{room.detail}</span>
          </span>
        </button>
      </li>
    ))

  /** The rows of some designs. */
  const designRows = (list: PickerGroup[]) =>
    list.map((group) => (
      <li key={group.id}>
        <button type="button" className={ROW} onClick={() => openGroup(group)} data-picker-design={group.id}>
          <Thumbnail url={group.rooms.find((room) => room.photoUrl)?.photoUrl ?? null} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{group.name}</span>
            <span className="block text-xs text-muted-foreground">
              {group.rooms.length} {group.rooms.length === 1 ? "room" : "rooms"}
            </span>
          </span>
          <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
        </button>
      </li>
    ))

  return (
    <>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input aria-label="Search designs and rooms" className="pl-9" placeholder="Search by name" value={words} onChange={(event) => setWords(event.target.value)} data-picker-search />
      </div>

      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="max-h-[22rem] min-h-40 space-y-3 overflow-y-auto p-1">
          {found ? (
            found.designs.length + found.rooms.length === 0 ? (
              <p className="text-sm text-muted-foreground" data-picker-nothing>
                No design or room has that name.
              </p>
            ) : (
              <>
                {found.designs.length > 0 && <ul className="space-y-2">{designRows(found.designs)}</ul>}
                {found.rooms.length > 0 && <ul className="space-y-2">{roomRows(found.rooms)}</ul>}
              </>
            )
          ) : shown ? (
            <>
              {shown.id !== NO_DESIGN || groups.length > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOpenId(null)
                      setPicked(null)
                    }}
                    data-picker-back
                  >
                    <ArrowLeftIcon data-icon="inline-start" />
                    Designs
                  </Button>
                  <p className="min-w-0 truncate text-sm font-semibold">{shown.name}</p>
                </div>
              ) : null}
              <ul className="space-y-2">{roomRows(shown.rooms)}</ul>
            </>
          ) : groups.length === 0 ? (
            <p className="text-sm text-muted-foreground" data-no-free-rooms>
              You haven&apos;t built a room yet.
            </p>
          ) : (
            <ul className="space-y-2">{designRows(groups)}</ul>
          )}
        </div>
        <div className="order-first md:order-none">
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
