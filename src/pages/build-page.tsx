import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon, BoxIcon, ImageIcon } from "lucide-react"
import { toast } from "sonner"

import { Page, PageTitle } from "@/components/page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { createPlan } from "@/features/builder/api"
import { LayoutChoice } from "@/features/builder/room/layout-choice"
import { BuildProgress } from "@/features/builder/photo/build-progress"
import { changeBuildStep } from "@/features/builder/views/build-motion"
import { FloorChoice, FloorColorChoice } from "@/features/builder/inspector/floor-choice"
import { PhotoStart } from "@/features/builder/photo/photo-start"
import { NewDesignDialog } from "@/features/designs/new-design-dialog"
import { useAccount } from "@/features/account/api"
import { useDesigns } from "@/features/designs/api"
import { DesignPicker } from "@/features/builder/photo/design-picker"
import type { DesignChoice, NewDesign } from "@/features/builder/types"
import { ColorChoice, NumberField } from "@/features/builder/inspector/fields"
import { TileShapeChoice } from "@/features/builder/inspector/tile-shape-choice"
import { useAiAvailability } from "@/features/rooms/api"
import { useBusyWhile } from "@/stores/busy-store"
import { useAiChoice } from "@/features/upload/use-ai-choice"
import { errorMessage } from "@/lib/api"
import { starterRoom, type RoomMeasurements } from "@/features/builder/room/starter-room"
import { BUILD_MOTION, BUILD_STEP, BUILDER, FLOOR_TYPE, LAYOUT, MESSAGES, QUERY_KEYS, ROOM_TYPE, ROOM_TYPE_NAMES, ROUTES, TILE_PATTERN, type BuildStep, type FloorType, type LayoutMode, type RoomType, type TilePattern } from "@/lib/constants"
import { SwatchFan } from "@/components/swatch-fan"

/** The steps before the floor plan: how to start, then the walls and the floor, or the photo. */
type Step = "start" | BuildStep

/** Where each step comes in Build a room, to tell going forward from going back. */
const STEP_ORDER: Record<Step, number> = { start: 0, [BUILD_STEP.Walls]: 1, [BUILD_STEP.Photo]: 1, [BUILD_STEP.Floor]: 2, [BUILD_STEP.Design]: 3 }

/** The two ways to start, each with what it does. */
const STARTS = [
  {
    step: BUILD_STEP.Walls,
    icon: BoxIcon,
    title: "Design in 3D, then make a photo",
    text: "Set the walls and floor, place windows, doors and furniture on a plan, and the AI turns the 3D view into a realistic photo.",
    action: "Start with the walls",
  },
  {
    step: BUILD_STEP.Photo,
    icon: ImageIcon,
    title: "Start from a photo",
    text: "Upload a photo of a room: the AI reads it into a 3D plan you can rearrange, refurnish and restyle, then photograph again.",
    action: "Upload a photo",
  },
] as const

/**
 * Route `/build`: building a room. First the two ways to start: from scratch, or from a photo. From scratch, step 1,
 * the walls: the room type (which decides the common objects offered), the width, length and ceiling height in
 * metres, and the walls' color. Step 2, the floor: what it is made of and its color. Step 3 chooses a layout or opens photo styling. From a photo, the photo is read into a plan, which opens.
 */
export function BuildPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const availability = useAiAvailability().data
  const [ai] = useAiChoice(availability)
  const search = useSearch({ from: ROUTES.build })
  const account = useAccount().data
  const signedIn = account?.signedIn === true
  const designsQuery = useDesigns(signedIn)
  const designs = designsQuery.data
  const [roomType, setRoomType] = useState<RoomType>(search.roomType ?? BUILDER.start.roomType)
  const [name, setName] = useState("")
  const [measurements, setMeasurements] = useState<Partial<RoomMeasurements>>({})
  const { walls, floor: defaultFloor } = starterRoom(roomType, measurements)
  const [wallColor, setWallColor] = useState<string>(BUILDER.start.wall)
  const [chosenFloor, setFloor] = useState<{ type: FloorType; color: string }>()
  const floor = chosenFloor ?? defaultFloor
  // A tiled floor's pattern; the room default (a square grid) when not chosen.
  const [floorTiles, setFloorTiles] = useState<TilePattern | null>(null)
  const [layout, setLayout] = useState<LayoutMode>(LAYOUT.Suggested)
  const automatic = layout === LAYOUT.Automatic
  const [busy, setBusy] = useState(false)

  useBusyWhile(busy)
  // The New design dialog: asked for, or closed by the user (it opens by itself while they have no design).
  const [asking, setAsking] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const newDesign: NewDesign | undefined = !search.design && search.newDesign ? { name: search.newDesign, description: search.newDescription ?? "" } : undefined
  const choice: DesignChoice = { designId: search.design, newDesign }
  // A signed-in user chooses the design first (guests have none: their rooms are kept when they sign up).
  const needsChoice = signedIn && !search.design && !newDesign
  const step: Step = needsChoice ? "start" : (search.step ?? "start")
  const askingNew = asking || (signedIn && designs?.length === 0 && needsChoice && !dismissed)

  /** Goes back to the room type's own floor: a floor picked for another type, or for an earlier room, isn't kept. */
  const resetFloor = () => {
    setFloor(undefined)
    setFloorTiles(null)
  }

  /** Goes to a step, as a new page in the browser's history (so Back comes back), sliding the way it goes. */
  const setStep = (next: Step) => {
    const motion = STEP_ORDER[next] < STEP_ORDER[step] ? BUILD_MOTION.Back : BUILD_MOTION.Forward

    void changeBuildStep(motion, () => navigate({ to: ROUTES.build, search: { ...search, step: next === "start" ? undefined : next } }))
  }

  /**
   * Chooses the design the room goes into: one of the user's, or a new one.
   * @param chosen - The design's id, or the new design's name and description.
   */
  const chooseDesign = (chosen: { designId: string } | NewDesign) => {
    const picked = "designId" in chosen ? { design: chosen.designId, newDesign: undefined, newDescription: undefined } : { design: undefined, newDesign: chosen.name, newDescription: chosen.description || undefined }

    setAsking(false)
    void navigate({ to: ROUTES.build, search: { ...search, ...picked }, replace: true })
  }

  const start = async () => {
    setBusy(true)

    try {
      const plan = await createPlan(
        { name: name.trim(), roomType, ...walls, wallColor, floorColor: floor.color, floorType: floor.type, furnish: layout === LAYOUT.Suggested, ...choice, floorTiles: floor.type === FLOOR_TYPE.Tiles ? floorTiles : null },
        availability?.canChoose ? ai : undefined
      )

      // The plan is already known: the floor plan opens with it at once, as the page dives into it.
      queryClient.setQueryData(QUERY_KEYS.plan(plan.id), plan)
      await changeBuildStep(BUILD_MOTION.Enter, () => navigate({ to: ROUTES.plan, params: { planId: plan.id }, search: { automatic: automatic || undefined } }))
    } catch (error) {
      toast.error(errorMessage(error))
      setBusy(false)
    }
  }

  /** A Back button to an earlier step. */
  const back = (to: Step) => (
    <Button type="button" size="lg" variant="outline" disabled={busy} onClick={() => setStep(to)}>
      <ArrowLeftIcon data-icon="inline-start" />
      Back
    </Button>
  )

  if (step === "start" || step === BUILD_STEP.Photo) {
    return (
      <Page className="space-y-6" data-build-step={step}>
        <PageTitle
          title={step === "start" ? "Build a room" : "Start from a photo"}
          description={
            step === "start"
              ? "Two ways to start. Either way you end up with a room in 3D that you can change and photograph."
              : "A photo of the whole room, taken from near a wall, works best. The plan opens seen from where the photo was taken, with your photo beside it."
          }
        />
        {step === "start" && signedIn && designs && (
          <DesignPicker
            designs={designs}
            designId={search.design}
            newDesign={newDesign}
            onPick={(designId) => chooseDesign({ designId })}
            onNew={() => setAsking(true)}
          />
        )}
        {step === "start" && signedIn && designsQuery.isError && (
          <p className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm" role="alert" data-designs-failed>
            {MESSAGES.designsLoadFailed}, so the room can&apos;t be given one yet.
            <Button variant="outline" size="sm" onClick={() => void designsQuery.refetch()}>
              Try again
            </Button>
          </p>
        )}
        {step === "start" && account && !signedIn && (
          <p className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground" data-guest-design-hint>
            <Link to={ROUTES.signIn} search={{ redirect: ROUTES.build }} className="font-medium text-foreground underline-offset-4 hover:underline">
              Sign in
            </Link>{" "}
            to choose the design the room goes into. Without an account, its photos are kept and saved when you sign up.
          </p>
        )}
        {step === "start" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {STARTS.map(({ step: next, icon: Icon, title, text, action }) => (
              <button
                key={next}
                type="button"
                disabled={!account || needsChoice}
                onClick={() => {
                  resetFloor()
                  setWallColor(BUILDER.start.wall)
                  setStep(next)
                }}
                className="group flex flex-col gap-3 rounded-2xl border bg-card p-6 text-left shadow-soft outline-none transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:border-border disabled:hover:shadow-soft"
                data-build-choice={next}
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="font-heading text-xl font-semibold tracking-tight">{title}</span>
                <span className="text-sm text-pretty text-muted-foreground">{text}</span>
                <span className="mt-auto flex items-center gap-1.5 pt-2 text-sm font-medium text-primary">
                  {action}
                  <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="max-w-3xl space-y-6">
            <PhotoStart ai={availability?.canChoose ? ai : undefined} choice={choice} />
            {back("start")}
          </div>
        )}
        <NewDesignDialog
          open={askingNew}
          onOpenChange={(open) => {
            setAsking(open)
            setDismissed(!open)
          }}
          initial={newDesign}
          onSave={(details) => chooseDesign(details)}
        />
      </Page>
    )
  }

  return (
    <Page>
      <form
        className="space-y-5"
        aria-label="New room"
        data-build-step={step}
        onSubmit={(event) => {
          event.preventDefault()

          if (step === BUILD_STEP.Walls) {
            setStep(BUILD_STEP.Floor)
          } else if (step === BUILD_STEP.Floor) {
            setStep(BUILD_STEP.Design)
          } else if (!busy) {
            void start()
          }
        }}
      >
        <BuildProgress step={step === BUILD_STEP.Walls ? 1 : step === BUILD_STEP.Floor ? 2 : 3} />
        {step === BUILD_STEP.Walls && <PageTitle title="Build a room" description="Set the room dimensions and wall color. Then choose the floor and how to furnish the room." />}
        {step === BUILD_STEP.Floor && <PageTitle title="Choose the floor" description="Choose the floor material and color. You can change both later." />}
        {step === BUILD_STEP.Design && <PageTitle title="Choose how to start" description={ROOM_TYPE_NAMES[roomType] + " · " + walls.width + " × " + walls.length + " m"} />}

        {step === BUILD_STEP.Walls ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="room-type">Room type</Label>
                <NativeSelect id="room-type" aria-label="Room type" value={roomType} onChange={(event) => {
                  setRoomType(event.target.value as RoomType)
                  resetFloor()
                }}>
                  {Object.values(ROOM_TYPE).map((type) => (
                    <option key={type} value={type}>{ROOM_TYPE_NAMES[type]}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-name">Name (optional)</Label>
                <Input id="plan-name" value={name} maxLength={80} placeholder="Such as: our living room" onChange={(event) => setName(event.target.value)} />
              </div>
            </div>

            <div className="grid items-start gap-5 md:grid-cols-2">
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Walls, in metres</legend>
                <div className="grid grid-cols-3 gap-3">
                  <NumberField label="Width" step={0.1} value={walls.width} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(width) => setMeasurements({ ...measurements, width })} />
                  <NumberField label="Length" step={0.1} value={walls.length} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(length) => setMeasurements({ ...measurements, length })} />
                  <NumberField label="Ceiling height" step={0.1} value={walls.height} min={BUILDER.ceiling.min} max={BUILDER.ceiling.max} onCommit={(height) => setMeasurements({ ...measurements, height })} />
                </div>
                <p className="text-xs text-muted-foreground tabular-nums" data-room-size>
                  {walls.width} × {walls.length} m · {Math.round(walls.width * walls.length * 10) / 10} m²
                </p>
              </fieldset>

              <ColorChoice label="Walls" value={wallColor} colors={BUILDER.wallColors} onPick={setWallColor} />
            </div>

            <div className="flex flex-wrap gap-2">
              {back("start")}
              <Button type="submit" size="lg">
                Next: the floor
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </>
        ) : step === BUILD_STEP.Floor ? (
          <>
            <div className="grid items-start gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-medium">Floor type</p>
                <FloorChoice value={floor.type} color={floor.color} onPick={(type) => setFloor({ ...floor, type })} />
              </div>
              <div className="space-y-4">
                <FloorColorChoice type={floor.type} value={floor.color} onPick={(color) => setFloor({ ...floor, color })} />
                {floor.type === FLOOR_TYPE.Tiles && (
                  <div data-build-floor-tiles>
                    <TileShapeChoice label="Tile shape" value={floorTiles} fallback={TILE_PATTERN.Grid} color={floor.color} onPick={setFloorTiles} roomDefault={false} />
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {back(BUILD_STEP.Walls)}
              <Button type="submit" size="lg">
                Next: design
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </>
        ) : (
          <>
            <LayoutChoice value={layout} onChange={setLayout} />
            <div className="flex flex-wrap gap-2">
              {back(BUILD_STEP.Floor)}
              <Button type="submit" size="lg" once disabled={busy}>
                {busy ? <SwatchFan icon="inline-start" /> : null}
                {automatic ? "Choose photo style" : "Open room"}
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </>
        )}
      </form>

    </Page>
  )
}
