import { useRef, useState } from "react"
import { Link } from "@tanstack/react-router"
import { BoxIcon, ImageIcon, PlusIcon, RotateCwIcon, XIcon } from "lucide-react"

import { ModeToggle } from "@/components/mode-toggle"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { OrbitPose } from "@/features/builder/scene/room-orbit"
import { RoomTypeDot } from "@/components/room-type-badge"
import { OrbitView } from "@/features/builder/views/orbit-view"
import { BUILD_KIND, LIMITS, ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"
import { AddBuiltRoomDialog } from "./add-built-room-dialog"
import { useAddFloorRoom, useFloorPlans, useSaveFloor, usePlanSummaries } from "./api"
import { FloorCanvas } from "./floor-canvas"
import { placedOnFloor, stackBases, stairwells } from "./floor-geometry"
import { FloorPhotosDialog } from "./floor-photos-dialog"
import type { Floor, FloorPlace } from "./types"
import { t } from "@/lib/i18n"

/** How a floor is shown: its plan, to arrange the rooms, or in 3D. */
const VIEWS = [
  { id: "plan", name: "photos.viewPlan" },
  { id: "orbit", name: "photos.viewOrbit" },
] as const

/** Which floors the Orbit shows: the floor itself, or all the design's floors stacked. */
const SCOPES = [
  { id: "one", name: "photos.thisFloor" },
  { id: "all", name: "photos.allFloors" },
] as const

/**
 * One floor: its plan view and its rooms.
 * @param props.floor - The floor shown.
 * @param props.floors - All floors, to know which rooms are taken.
 * @param props.onOpen - Shows a room's photos, when the page has its own way; a click on the plan does it too.
 */
export function FloorEditor({ floor, floors, onOpen }: { floor: Floor; floors: Floor[]; onOpen?: (planId: string) => void }) {
  const summaries = usePlanSummaries(true)
  // A room is on the floor once it has a photo; until then it is kept, unseen.
  const photographed = new Set(summaries.data?.filter((plan) => plan.photos > 0).map((plan) => plan.id))
  // The design's floors, bottom to top: each is a level, and a staircase on one comes up through the next.
  const stack = floors.filter((other) => other.designId === floor.designId)
  const level = Math.max(0, stack.findIndex((other) => other.id === floor.id))
  const placesOn = (other: Floor) => other.rooms.filter((room) => photographed.has(room.planId))
  const places = placesOn(floor)
  const { plans, loading } = useFloorPlans([...new Set(stack.flatMap((other) => placesOn(other).map((room) => room.planId)))])
  const save = useSaveFloor()
  const addRoom = useAddFloorRoom()
  const [chosen, setChosen] = useState<string | null>(null)
  const [picking, setPicking] = useState(false)
  const [looking, setLooking] = useState<string | null>(null)
  const [wanted, setView] = useState<(typeof VIEWS)[number]["id"]>("plan")
  const [scope, setScope] = useState<(typeof SCOPES)[number]["id"]>("one")
  const pose = useRef<OrbitPose | null>(null)
  /** A floor's rooms that have loaded, each with its place. */
  const roomsOn = (other: Floor) =>
    placesOn(other).flatMap((place) => {
      const plan = plans.find((p) => p.id === place.planId)

      return plan ? [{ plan, place }] : []
    })
  const rooms = roomsOn(floor)
  const wells = level > 0 ? stairwells(roomsOn(stack[level - 1])) : []
  const picked = rooms.find((room) => room.plan.id === chosen)
  const full = floor.rooms.length >= LIMITS.floor.rooms
  const look = onOpen ?? setLooking
  // An empty floor has nothing to see in 3D.
  const view = rooms.length > 0 ? wanted : "plan"
  const stacked = view === "orbit" && scope === "all" && stack.length > 1

  /** The rooms the Orbit shows: this floor's, or every floor's, each floor on top of the one below with its stairwell cut in its floor. */
  const orbitRooms = () => {
    if (!stacked) {
      return rooms.map((room) => placedOnFloor(room, 0, wells))
    }

    const storeys = stack.map(roomsOn)
    const bases = stackBases(storeys.map((here) => here.map(({ plan }) => plan.height)))

    return storeys.flatMap((here, index) => {
      const below = index > 0 ? stairwells(storeys[index - 1]) : []

      return here.map((room) => placedOnFloor(room, bases[index], below))
    })
  }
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
        <div className="relative flex h-[60dvh] min-h-80 flex-col overflow-hidden rounded-2xl border bg-muted/40 shadow-soft">
          {rooms.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 px-2 pt-2 [&>div]:mx-0">
              <ModeToggle label={t("photos.floorView")} modes={VIEWS.map(({ id, name }) => ({ id, name: t(name) }))} value={view} onPick={setView} data="floor-view" />
              {view === "orbit" && stack.length > 1 && (
                <ModeToggle label={t("photos.floorsShown")} modes={SCOPES.map(({ id, name }) => ({ id, name: t(name) }))} value={scope} onPick={setScope} data="floor-scope" />
              )}
            </div>
          )}
          {(loading || summaries.isPending) && rooms.length === 0 ? (
            <Skeleton className="size-full" />
          ) : view === "orbit" ? (
            <div className="min-h-0 flex-1 pt-1" data-floor-orbit>
              <OrbitView subject={orbitRooms()} pose={pose} marked={stacked ? null : chosen} />
            </div>
          ) : (
            <div className="relative min-h-0 flex-1">
              <FloorCanvas floorId={floor.id} name={floor.name} rooms={rooms} chosen={chosen} onChoose={setChosen} onPlace={place} onOpen={onOpen} stairwells={wells} />
              {places.length === 0 && (
                <p className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted-foreground" data-floor-empty>
                  {t("photos.noRoomsHereYet")}
                </p>
              )}
            </div>
          )}
        </div>

        <aside aria-label={t("photos.roomsOnThisFloor")} className="space-y-3 rounded-2xl border bg-card p-4 shadow-soft">
          <h2 className="font-sans text-sm font-semibold tracking-normal">
            Rooms ({rooms.length}){rooms.length > 0 && <span className="font-normal text-muted-foreground tabular-nums"> · {Math.round(area * 10) / 10} m²</span>}
          </h2>
          <div className="flex flex-col gap-2">
            {full ? (
              <Button disabled>
                <PlusIcon data-icon="inline-start" />
                {t("photos.addRoom")}
              </Button>
            ) : (
              <Button asChild>
                <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Room, floor: floor.id, design: floor.designId }} data-add-floor-room>
                  <PlusIcon data-icon="inline-start" />
                  {t("photos.addRoom")}
                </Link>
              </Button>
            )}
            <Button variant="outline" disabled={full} onClick={() => setPicking(true)} data-add-built-room>
              {t("photos.addABuiltRoom")}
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
                  <span className="flex items-center gap-2">
                    <RoomTypeDot type={plan.roomType} />
                    <span className="truncate">{plan.name || ROOM_TYPE_NAMES[plan.roomType]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {picked ? (
            <div className="flex flex-col gap-2 border-t pt-3" data-floor-room-actions>
              <Button size="sm" onClick={() => look(picked.plan.id)} data-view-floor-photos>
                <ImageIcon data-icon="inline-start" />
                {t("photos.viewPhotos")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => place({ ...picked.place, turn: (picked.place.turn + 90) % 360 })} data-turn-room>
                <RotateCwIcon data-icon="inline-start" />
                {t("photos.turn")}
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link to={ROUTES.plan} params={{ planId: picked.plan.id }} data-open-floor-room>
                  <BoxIcon data-icon="inline-start" />
                  {t("photos.openRoom")}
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
                {t("photos.takeOffFloor")}
              </Button>
            </div>
          ) : (
            rooms.length > 0 && <p className="text-xs text-muted-foreground">{t("photos.chooseARoomTo2")}</p>
          )}
        </aside>
      </div>

      <FloorPhotosDialog plan={plans.find((plan) => plan.id === looking) ?? null} onClose={() => setLooking(null)} />

      <AddBuiltRoomDialog
        open={picking}
        onOpenChange={setPicking}
        designId={floor.designId}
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
