import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon, BoxIcon, ImageIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { Page, PageTitle } from "@/components/page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createPlan } from "@/features/builder/api"
import { BuildProgress } from "@/features/builder/build-progress"
import { changeBuildStep } from "@/features/builder/build-motion"
import { FloorChoice, FloorColorChoice } from "@/features/builder/floor-choice"
import { PhotoStart } from "@/features/builder/photo-start"
import { NewDesignDialog } from "@/features/designs/new-design-dialog"
import { useAccount } from "@/features/account/api"
import { useDesigns } from "@/features/designs/api"
import { DesignPicker } from "@/features/builder/design-picker"
import type { DesignChoice, NewDesign } from "@/features/builder/api"
import { ColorChoice, NumberField } from "@/features/builder/fields"
import { TileShapeChoice } from "@/features/builder/tile-shape-choice"
import { useAiAvailability } from "@/features/rooms/api"
import { useAiChoice } from "@/features/upload/use-ai-choice"
import { errorMessage } from "@/lib/api"
import { BUILD_MOTION, BUILD_STEP, BUILDER, FLOOR_TYPE, FLOOR_TYPE_NAMES, MESSAGES, QUERY_KEYS, ROOM_TYPE, ROOM_TYPE_NAMES, ROUTES, TILE_PATTERN, type BuildStep, type FloorType, type RoomType, type TilePattern } from "@/lib/constants"
import { SwatchFan } from "@/components/swatch-fan"

/** The steps before the floor plan: how to start, then the walls and the floor, or the photo. */
type Step = "start" | BuildStep

/** Where each step comes in Build a room, to tell going forward from going back. */
const STEP_ORDER: Record<Step, number> = { start: 0, [BUILD_STEP.Walls]: 1, [BUILD_STEP.Photo]: 1, [BUILD_STEP.Floor]: 2 }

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
 * metres, and the walls' color. Step 2, the floor: what it is made of and its color. A to-scale outline follows the
 * choices. Then the floor plan opens. From a photo, the photo is read into a plan, which opens.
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
  const [roomType, setRoomType] = useState<RoomType>(BUILDER.start.roomType)
  const [name, setName] = useState("")
  const [walls, setWalls] = useState<{ width: number; length: number; height: number }>({ width: BUILDER.start.width, length: BUILDER.start.length, height: BUILDER.start.height })
  const [wallColor, setWallColor] = useState<string>(BUILDER.start.wall)
  const [floor, setFloor] = useState<{ type: FloorType; color: string }>({ type: BUILDER.start.floorType, color: BUILDER.start.floor })
  // A tiled floor's pattern; the room default (a square grid) when not chosen.
  const [floorTiles, setFloorTiles] = useState<TilePattern | null>(null)
  const [furnish, setFurnish] = useState(true)
  const [busy, setBusy] = useState(false)
  // The New design dialog: asked for, or closed by the user (it opens by itself while they have no design).
  const [asking, setAsking] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const newDesign: NewDesign | undefined = !search.design && search.newDesign ? { name: search.newDesign, description: search.newDescription ?? "" } : undefined
  const choice: DesignChoice = { designId: search.design, newDesign }
  // A signed-in user chooses the design first (guests have none: their rooms are kept when they sign up).
  const needsChoice = signedIn && !search.design && !newDesign
  const step: Step = needsChoice ? "start" : (search.step ?? "start")
  const askingNew = asking || (signedIn && designs?.length === 0 && needsChoice && !dismissed)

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
        { name: name.trim(), roomType, ...walls, wallColor, floorColor: floor.color, floorType: floor.type, furnish, ...choice, floorTiles: floor.type === FLOOR_TYPE.Tiles ? floorTiles : null },
        availability?.canChoose ? ai : undefined
      )

      // The plan is already known: the floor plan opens with it at once, as the page dives into it.
      queryClient.setQueryData(QUERY_KEYS.plan(plan.id), plan)
      await changeBuildStep(BUILD_MOTION.Enter, () => navigate({ to: ROUTES.plan, params: { planId: plan.id } }))
    } catch (error) {
      toast.error(errorMessage(error))
      setBusy(false)
    }
  }

  // The outline: the room's floor to scale in a 200 px box.
  const scale = 200 / Math.max(walls.width, walls.length)
  /** A Back button to an earlier step. */
  const back = (to: Step) => (
    <Button type="button" size="lg" variant="outline" onClick={() => setStep(to)}>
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
                onClick={() => setStep(next)}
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
    <Page className="grid gap-8 md:grid-cols-[minmax(0,1fr)_16rem]">
      <form
        className="space-y-6"
        aria-label="New room"
        data-build-step={step}
        onSubmit={(event) => {
          event.preventDefault()

          if (step === BUILD_STEP.Walls) {
            setStep(BUILD_STEP.Floor)
          } else {
            void start()
          }
        }}
      >
        <BuildProgress step={step === BUILD_STEP.Walls ? 1 : 2} />
        <PageTitle
          title={step === BUILD_STEP.Walls ? "Build a room" : "Choose the floor"}
          description={
            step === BUILD_STEP.Walls
              ? "Start with the walls. Then choose the floor, place the windows, doors and furniture, and make a photo of it."
              : "What the floor is made of, and its color. You can change both later."
          }
        />

        {step === BUILD_STEP.Walls ? (
          <>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Room type</legend>
              <div role="radiogroup" aria-label="Room type" className="flex flex-wrap gap-2">
                {Object.values(ROOM_TYPE).map((type) => (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={roomType === type}
                    onClick={() => setRoomType(type)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      roomType === type && "border-primary bg-accent text-accent-foreground hover:bg-accent"
                    )}
                  >
                    {ROOM_TYPE_NAMES[type]}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="plan-name">Name (optional)</Label>
              <Input id="plan-name" value={name} maxLength={80} placeholder="Such as: our living room" onChange={(event) => setName(event.target.value)} />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Walls, in metres</legend>
              <div className="grid max-w-md grid-cols-3 gap-3">
                <NumberField label="Width" step={0.1} value={walls.width} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(width) => setWalls({ ...walls, width })} />
                <NumberField label="Length" step={0.1} value={walls.length} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(length) => setWalls({ ...walls, length })} />
                <NumberField label="Ceiling height" step={0.1} value={walls.height} min={BUILDER.ceiling.min} max={BUILDER.ceiling.max} onCommit={(height) => setWalls({ ...walls, height })} />
              </div>
            </fieldset>

            <div className="max-w-md">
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
        ) : (
          <>
            <div className="max-w-md space-y-2">
              <p className="text-sm font-medium">Floor type</p>
              <FloorChoice value={floor.type} color={floor.color} onPick={(type) => setFloor({ ...floor, type })} />
            </div>
            <div className="max-w-md">
              <FloorColorChoice type={floor.type} value={floor.color} onPick={(color) => setFloor({ ...floor, color })} />
            </div>
            {floor.type === FLOOR_TYPE.Tiles && (
              <div className="max-w-md" data-build-floor-tiles>
                <TileShapeChoice label="Tile shape" value={floorTiles} fallback={TILE_PATTERN.Grid} color={floor.color} onPick={setFloorTiles} roomDefault={false} />
              </div>
            )}
            <label className="flex max-w-md items-start gap-3 rounded-xl border p-3 text-sm" data-furnish>
              <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={furnish} onChange={(event) => setFurnish(event.target.checked)} />
              <span>
                <span className="font-medium">Start with a suggested layout</span>
                <span className="block text-muted-foreground">
                  A door, windows and the usual {ROOM_TYPE_NAMES[roomType].toLowerCase()} furniture, sized for {walls.width} × {walls.length} m with the
                  usual walkways. Move, resize or delete anything afterwards.
                </span>
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              {back(BUILD_STEP.Walls)}
              <Button type="submit" size="lg" once disabled={busy}>
                {busy ? <SwatchFan icon="inline-start" /> : null}
                Next: place the furniture
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </>
        )}
      </form>

      <figure className="hidden flex-col items-center gap-3 md:flex" aria-label="The room from above">
        <div className="grid size-56 place-items-center">
          <div
            className="rounded-sm shadow-soft ring-8"
            style={{ width: walls.width * scale, height: walls.length * scale, backgroundColor: floor.color, ["--tw-ring-color" as string]: wallColor }}
            data-room-outline
          />
        </div>
        <figcaption className="text-center text-sm text-muted-foreground tabular-nums">
          {walls.width} × {walls.length} m · {Math.round(walls.width * walls.length * 10) / 10} m²
          {step === BUILD_STEP.Floor && <span className="block">{FLOOR_TYPE_NAMES[floor.type]}</span>}
        </figcaption>
      </figure>
    </Page>
  )
}
