import { useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { AlertTriangleIcon, ArrowLeftIcon, BoxIcon, ImageIcon, LayoutGridIcon, PlusIcon, RotateCwIcon, XIcon } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { Page, PageTitle } from "@/components/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { BUILD_KIND, LIMITS, MESSAGES, ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"
import { AddBuiltRoomDialog } from "./add-built-room-dialog"
import { useAddFloorRoom, useCreateFloor, useFloorPlans, useFloors, useSaveFloor } from "./api"
import { FloorBar } from "./floor-bar"
import { FloorCanvas } from "./floor-canvas"
import { FloorPhotosDialog } from "./floor-photos-dialog"
import type { Floor, FloorPlace } from "./types"

/**
 * The Builder's floors: choose or create one, arrange its rooms on the plan view, and add rooms to it.
 * @param props.floorId - The floor to show; the first one when missing or gone.
 */
export function FloorView({ floorId }: { floorId?: string }) {
  const query = useFloors()
  const create = useCreateFloor()
  const navigate = useNavigate()
  const floors = query.data ?? []
  const floor = floors.find((f) => f.id === floorId) ?? floors[0]

  /** Shows another floor. */
  const show = (id: string | undefined) => void navigate({ to: ROUTES.build, search: { kind: BUILD_KIND.Floor, floor: id }, replace: true })

  /** Creates the next floor and shows it. */
  const add = () => {
    create.mutate(floors.length === 0 ? "Ground floor" : `Floor ${floors.length + 1}`, { onSuccess: (made) => show(made.id) })
  }

  return (
    <Page className="space-y-6" data-build-step="floor-plan">
      <Button variant="ghost" size="sm" className="-ml-2.5" asChild>
        <Link to={ROUTES.build}>
          <ArrowLeftIcon data-icon="inline-start" />
          Builder
        </Link>
      </Button>
      <PageTitle title="Floor plan" description="Add rooms to a floor and drag them next to each other." />
      {query.isError ? (
        <EmptyState
          tone="error"
          icon={AlertTriangleIcon}
          title={MESSAGES.floorsLoadFailed}
          text="Check your connection and try again."
          action={<Button onClick={() => void query.refetch()}>Try again</Button>}
        />
      ) : query.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !floor ? (
        <EmptyState
          icon={LayoutGridIcon}
          title="No floor yet"
          text="A floor puts your rooms side by side on one plan."
          action={
            <Button size="lg" once disabled={create.isPending} onClick={add} data-new-floor>
              <PlusIcon data-icon="inline-start" />
              Create a floor
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Outside the floor's own part, which starts over for each floor, so the tabs' highlight can slide. */}
          <FloorBar floor={floor} floors={floors} onShow={show} onNew={add} creating={create.isPending} />
          <FloorEditor key={floor.id} floor={floor} floors={floors} />
        </div>
      )}
    </Page>
  )
}

/**
 * One floor: its plan view and its rooms.
 * @param props.floor - The floor shown.
 * @param props.floors - All floors, to know which rooms are taken.
 */
function FloorEditor({ floor, floors }: { floor: Floor; floors: Floor[] }) {
  const { plans, loading } = useFloorPlans(floor.rooms.map((room) => room.planId))
  const save = useSaveFloor()
  const addRoom = useAddFloorRoom()
  const [chosen, setChosen] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const [looking, setLooking] = useState(false)
  const rooms = floor.rooms.flatMap((place) => {
    const plan = plans.find((p) => p.id === place.planId)

    return plan ? [{ plan, place }] : []
  })
  const picked = rooms.find((room) => room.plan.id === chosen)
  const full = floor.rooms.length >= LIMITS.floor.rooms
  // The rooms' floor area, from their outlines (the shoelace formula).
  const area = rooms.reduce((total, { plan }) => {
    const twice = plan.outline.reduce((sum, p, i) => {
      const next = plan.outline[(i + 1) % plan.outline.length]

      return sum + p.x * next.y - next.x * p.y
    }, 0)

    return total + Math.abs(twice) / 2 / 10_000
  }, 0)

  /** Saves the floor with these places. */
  const keep = (places: FloorPlace[]) => save.mutate({ id: floor.id, name: floor.name, rooms: places })

  /** Moves a room to its new place. */
  const place = (next: FloorPlace) => keep(floor.rooms.map((room) => (room.planId === next.planId ? next : room)))

  return (
    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300" data-floor={floor.id}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="relative h-[60dvh] min-h-80 overflow-hidden rounded-2xl border bg-muted/40 shadow-soft">
          {loading && rooms.length === 0 ? (
            <Skeleton className="size-full" />
          ) : (
            <>
              <FloorCanvas floorId={floor.id} name={floor.name} rooms={rooms} chosen={chosen} onChoose={setChosen} onPlace={place} />
              {floor.rooms.length === 0 && (
                <p className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground" data-floor-empty>
                  No rooms here yet. Add a room to start the floor.
                </p>
              )}
            </>
          )}
        </div>

        <aside aria-label="Rooms on this floor" className="space-y-3 rounded-2xl border bg-card p-4 shadow-soft">
          <h2 className="font-sans text-sm font-semibold tracking-normal">
            Rooms ({rooms.length}){rooms.length > 0 && <span className="font-normal text-muted-foreground tabular-nums"> · {Math.round(area * 10) / 10} m²</span>}
          </h2>
          <div className="flex flex-col gap-2">
            {full ? (
              <Button disabled>
                <PlusIcon data-icon="inline-start" />
                Add room
              </Button>
            ) : (
              <Button asChild>
                <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Room, floor: floor.id }} data-add-floor-room>
                  <PlusIcon data-icon="inline-start" />
                  Add room
                </Link>
              </Button>
            )}
            <Button variant="outline" disabled={full} onClick={() => setPicking(true)} data-add-built-room>
              Add a built room
            </Button>
          </div>
          <ul className="space-y-1.5">
            {rooms.map(({ plan }) => (
              <li key={plan.id}>
                <button
                  type="button"
                  aria-pressed={chosen === plan.id}
                  className="w-full truncate rounded-lg border px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                  data-floor-list-room={plan.id}
                  onClick={() => setChosen(chosen === plan.id ? null : plan.id)}
                >
                  {plan.name || ROOM_TYPE_NAMES[plan.roomType]}
                </button>
              </li>
            ))}
          </ul>
          {picked ? (
            <div className="flex flex-col gap-2 border-t pt-3" data-floor-room-actions>
              <Button size="sm" onClick={() => setLooking(true)} data-view-floor-photos>
                <ImageIcon data-icon="inline-start" />
                View photos
              </Button>
              <Button variant="outline" size="sm" onClick={() => place({ ...picked.place, turn: (picked.place.turn + 90) % 360 })} data-turn-room>
                <RotateCwIcon data-icon="inline-start" />
                Turn
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to={ROUTES.plan} params={{ planId: picked.plan.id }} data-open-floor-room>
                  <BoxIcon data-icon="inline-start" />
                  Open room
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                data-take-off-floor
                onClick={() => {
                  setChosen(null)
                  keep(floor.rooms.filter((room) => room.planId !== picked.plan.id))
                }}
              >
                <XIcon data-icon="inline-start" />
                Take off floor
              </Button>
            </div>
          ) : (
            rooms.length > 0 && <p className="text-xs text-muted-foreground">Choose a room to see, turn, open or take off.</p>
          )}
        </aside>
      </div>

      <FloorPhotosDialog plan={looking && picked ? picked.plan : null} onClose={() => setLooking(false)} />

      <AddBuiltRoomDialog
        open={picking}
        onOpenChange={setPicking}
        floorId={floor.id}
        floors={floors}
        onPick={(planId) => {
          setPicking(false)
          addRoom.mutate({ floorId: floor.id, planId })
        }}
      />
    </div>
  )
}
