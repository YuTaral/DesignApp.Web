import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { toast } from "sonner"

import { Page, PageTitle } from "@/components/page"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { createPlan } from "@/features/builder/api"
import { addFloorRoom, useFloors } from "@/features/floors/api"
import { FloorView } from "@/features/floors/floor-view"
import { LayoutChoice } from "@/features/builder/room/layout-choice"
import { BuildProgress } from "@/features/builder/photo/build-progress"
import { changeBuildStep } from "@/features/builder/views/build-motion"
import { FloorChoice, FloorColorChoice } from "@/features/builder/inspector/floor-choice"
import { ChoiceCard, KINDS } from "@/features/builder/photo/build-choices"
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
import { BUILD_KIND, BUILD_MOTION, BUILD_STEP, BUILDER, FLOOR_TYPE, LAYOUT, MESSAGES, QUERY_KEYS, ROOM_TYPE, ROOM_TYPE_NAMES, ROUTES, TILE_PATTERN, type BuildStep, type FloorType, type LayoutMode, type RoomType, type TilePattern } from "@/lib/constants"
import { SwatchFan } from "@/components/swatch-fan"
import { t } from "@/lib/i18n"

/** The steps before the floor plan: choosing the design the room goes into, when that is still open, then the room details. */
type Step = "start" | BuildStep

/** Where each step comes in Build a room, to tell going forward from going back. */
const STEP_ORDER: Record<Step, number> = { start: 0, [BUILD_STEP.Design]: 1, [BUILD_STEP.Walls]: 2, [BUILD_STEP.Floor]: 3 }

/** From scratch, the design determines whether the room needs finishes or just dimensions. */
export function BuildPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const availability = useAiAvailability().data
  const [ai] = useAiChoice(availability)
  const search = useSearch({ from: ROUTES.build })
  const account = useAccount().data
  const signedIn = account?.signedIn === true
  // An address that already says what to build (a design's Add room, a room type) goes on with a room.
  const kind = search.kind ?? (search.step || search.design || search.newDesign || search.roomType || search.layout ? BUILD_KIND.Room : undefined)
  // The floor the new room goes on, when it was started from one.
  const floorName = useFloors().data?.find((f) => f.id === search.floor)?.name
  const designsQuery = useDesigns(signedIn)
  const designs = designsQuery.data
  const [roomType, setRoomType] = useState<RoomType>(search.roomType ?? BUILDER.start.roomType)
  const [name, setName] = useState("")
  const [measurements, setMeasurements] = useState<Partial<RoomMeasurements>>({})
  const { walls, floor: defaultFloor } = starterRoom(roomType, measurements)
  const [wallColor, setWallColor] = useState<string>(BUILDER.start.wall)
  const [chosenFloor, setFloor] = useState<{ type: FloorType; color: string }>()
  // A tiled floor's pattern; the room default (a square grid) when not chosen.
  const [floorTiles, setFloorTiles] = useState<TilePattern | null>(null)
  const layout = search.layout ?? LAYOUT.Suggested
  const setLayout = (layout: LayoutMode) => void navigate({ to: ROUTES.build, search: { ...search, layout }, replace: true, resetScroll: false })
  const automatic = layout === LAYOUT.Automatic
  // Keep manual finishes when going Back, but never submit them for an automatic room.
  const floor = automatic ? defaultFloor : chosenFloor ?? defaultFloor
  const [busy, setBusy] = useState(false)

  useBusyWhile(busy)
  // The New design dialog: asked for, or closed by the user (it opens by itself while they have no design).
  const [asking, setAsking] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const newDesign: NewDesign | undefined = !search.design && search.newDesign ? { name: search.newDesign, description: search.newDescription ?? "" } : undefined
  const choice: DesignChoice = { designId: search.design, newDesign }
  // A signed-in user chooses the design first (guests have none: their rooms are kept when they sign up).
  const needsChoice = signedIn && !search.design && !newDesign
  const requested = automatic && search.step === BUILD_STEP.Floor ? BUILD_STEP.Walls : search.step
  // With the design known (or none to choose, for a guest) there is nothing to start by hand: the first step opens.
  const step: Step = !account || needsChoice ? "start" : (requested ?? BUILD_STEP.Design)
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
    void changeBuildStep(BUILD_MOTION.Forward, () => navigate({ to: ROUTES.build, search: { ...search, ...picked, step: undefined } }))
  }

  /** Goes back from the first step: to choosing another design for a signed-in user, to the Builder for a guest. */
  const leave = () => {
    const builder = search.floor ? { kind: BUILD_KIND.Floor, floor: search.floor } : {}
    const picker = { ...search, kind: BUILD_KIND.Room, step: undefined, design: undefined, newDesign: undefined, newDescription: undefined }

    resetFloor()
    setWallColor(BUILDER.start.wall)
    void changeBuildStep(BUILD_MOTION.Back, () => navigate({ to: ROUTES.build, search: signedIn ? picker : builder }))
  }

  const start = async () => {
    setBusy(true)

    try {
      const plan = await createPlan(
        {
          name: name.trim(), roomType, ...walls, ...choice, furnish: layout === LAYOUT.Suggested,
          wallColor: automatic ? BUILDER.start.wall : wallColor, floorColor: floor.color, floorType: floor.type,
          floorTiles: !automatic && floor.type === FLOOR_TYPE.Tiles ? floorTiles : null,
        },
        availability?.canChoose ? ai : undefined
      )

      const open = () => navigate({ to: ROUTES.plan, params: { planId: plan.id }, search: { automatic: automatic || undefined } })

      if (search.floor) {
        try {
          await addFloorRoom(search.floor, plan.id)
          await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.floors })
        } catch (error) {
          toast.error(MESSAGES.floorRoomNotAdded(errorMessage(error)))
        }
      }

      // The plan is already known, so its page opens with it at once.
      queryClient.setQueryData(QUERY_KEYS.plan(plan.id), plan)

      // The page dives into the floor plan, except for Automatic, which shows only its photo dialog.
      if (automatic) {
        await open()
      } else {
        await changeBuildStep(BUILD_MOTION.Enter, open)
      }
    } catch (error) {
      toast.error(errorMessage(error))
      setBusy(false)
    }
  }

  /** A Back button to an earlier step. */
  const back = (to: Step) => (
    <Button type="button" size="lg" variant="outline" disabled={busy} onClick={() => setStep(to)}>
      <ArrowLeftIcon data-icon="inline-start" />
      {t("builder.back")}
    </Button>
  )

  if (!kind) {
    return (
      <Page className="space-y-6" data-build-step="kind">
        <PageTitle title={t("builder.builder")} description={t("builder.buildASingleRoom")} />
        <div className="grid gap-5 sm:grid-cols-2">
          {KINDS.map(({ kind: next, ...card }) => (
            <ChoiceCard key={next} {...card} data-build-kind={next} onClick={() => void navigate({ to: ROUTES.build, search: { ...search, kind: next } })} />
          ))}
        </div>
      </Page>
    )
  }

  if (kind === BUILD_KIND.Floor) {
    return <FloorView designId={search.design} floorId={search.floor} home={search.home} />
  }

  if (step === "start") {
    return (
      <Page className="space-y-6" data-build-step={step}>
        <Button variant="ghost" size="sm" className="-ml-2.5" asChild>
          <Link to={ROUTES.build} search={search.floor ? { kind: BUILD_KIND.Floor, floor: search.floor } : {}}>
            <ArrowLeftIcon data-icon="inline-start" />
            <span className="max-w-64 truncate">{search.floor ? floorName ?? t("photos.floorPlan") : t("nav.builder")}</span>
          </Link>
        </Button>
        <PageTitle title={t("builder.buildARoom")} description={t("builder.startText")} />
        {floorName && (
          <p className="text-sm text-muted-foreground" data-for-floor>
            {t("builder.addedToFloor")} <span className="font-medium text-foreground">{floorName}</span>.
          </p>
        )}
        {signedIn && designs && (
          <DesignPicker
            designs={designs}
            designId={search.design}
            newDesign={newDesign}
            onPick={(designId) => chooseDesign({ designId })}
            onNew={() => setAsking(true)}
          />
        )}
        {signedIn && designsQuery.isError && (
          <p className="flex flex-wrap items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm" role="alert" data-designs-failed>
            {t("builder.designsFailedSo", { failed: MESSAGES.designsLoadFailed })}
            <Button variant="outline" size="sm" onClick={() => void designsQuery.refetch()}>
              {t("builder.tryAgain")}
            </Button>
          </p>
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

  const design = step === BUILD_STEP.Design
  const wallsStep = step === BUILD_STEP.Walls
  const last = automatic ? wallsStep : step === BUILD_STEP.Floor
  const nextLabel = automatic ? t("builder.nextRoomSize") : t("builder.nextWalls")
  const finishLabel = automatic ? t("builder.choosePhotoStyle") : t("builder.openRoom")

  return (
    <Page>
      <form
        className="space-y-5"
        aria-label={t("builder.newRoom")}
        data-build-step={step}
        onSubmit={(event) => {
          event.preventDefault()

          if (busy) return
          if (last) {
            void start()
          } else {
            setStep(design ? BUILD_STEP.Walls : BUILD_STEP.Floor)
          }
        }}
      >
        <BuildProgress step={design ? 1 : wallsStep ? 2 : 3} automatic={automatic} />
        {design && <PageTitle title={t("builder.chooseADesign")} description={t("builder.howWouldYouLike")} />}
        {design && floorName && (
          <p className="text-sm text-muted-foreground" data-for-floor>
            {t("builder.addedToFloor")} <span className="font-medium text-foreground">{floorName}</span>.
          </p>
        )}
        {design && !signedIn && (
          <p className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground" data-guest-design-hint>
            <Link to={ROUTES.signIn} search={{ redirect: ROUTES.build }} className="font-medium text-foreground underline-offset-4 hover:underline">
              {t("builder.signIn")}
            </Link>{" "}
            {t("builder.guestHint")}
          </p>
        )}
        {wallsStep && <PageTitle title={automatic ? t("builder.stepRoomSize") : t("builder.setTheWalls")} description={automatic
          ? t("builder.roomSizeText")
          : t("builder.wallsText")} />}
        {step === BUILD_STEP.Floor && <PageTitle title={t("builder.chooseTheFloor")} description={t("builder.chooseTheFloorMaterial")} />}

        {design ? (
          <LayoutChoice value={layout} onChange={setLayout} />
        ) : wallsStep ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="room-type">{t("builder.roomType")}</Label>
                <NativeSelect id="room-type" aria-label={t("builder.roomType")} value={roomType} onChange={(event) => {
                  setRoomType(event.target.value as RoomType)
                  resetFloor()
                }}>
                  {Object.values(ROOM_TYPE).map((type) => (
                    <option key={type} value={type}>{ROOM_TYPE_NAMES[type]}</option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-name">{t("builder.nameOptional")}</Label>
                <Input id="plan-name" value={name} maxLength={80} placeholder={t("builder.suchAsOurLiving")} onChange={(event) => setName(event.target.value)} />
              </div>
            </div>

            <div className={automatic ? "" : "grid items-start gap-5 md:grid-cols-2"}>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{automatic ? t("builder.roomDimensions") : t("builder.wallsMetres")}</legend>
                <div className="grid grid-cols-3 gap-3">
                  <NumberField label={t("builder.width")} step={0.1} value={walls.width} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(width) => setMeasurements({ ...measurements, width })} />
                  <NumberField label={t("builder.length")} step={0.1} value={walls.length} min={BUILDER.wall.min} max={BUILDER.wall.max} onCommit={(length) => setMeasurements({ ...measurements, length })} />
                  <NumberField label={t("builder.ceilingHeight")} step={0.1} value={walls.height} min={BUILDER.ceiling.min} max={BUILDER.ceiling.max} onCommit={(height) => setMeasurements({ ...measurements, height })} />
                </div>
                <p className="text-xs text-muted-foreground tabular-nums" data-room-size>
                  {walls.width} × {walls.length} {t("unit.m")} · {Math.round(walls.width * walls.length * 10) / 10} {t("unit.m2")}
                </p>
              </fieldset>

              {!automatic && <ColorChoice label={t("builder.walls")} value={wallColor} colors={BUILDER.wallColors} onPick={setWallColor} />}
            </div>
          </>
        ) : (
          <div className="grid items-start gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium">{t("builder.floorType")}</p>
              <FloorChoice value={floor.type} color={floor.color} onPick={(type) => setFloor({ ...floor, type })} />
            </div>
            <div className="space-y-4">
              <FloorColorChoice type={floor.type} value={floor.color} onPick={(color) => setFloor({ ...floor, color })} />
              {floor.type === FLOOR_TYPE.Tiles && (
                <div data-build-floor-tiles>
                  <TileShapeChoice label={t("builder.tileShape")} value={floorTiles} fallback={TILE_PATTERN.Grid} color={floor.color} onPick={setFloorTiles} roomDefault={false} />
                </div>
              )}
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {design ? (
            <Button type="button" size="lg" variant="outline" disabled={busy} onClick={leave}>
              <ArrowLeftIcon data-icon="inline-start" />
              {t("builder.back")}
            </Button>
          ) : back(wallsStep ? BUILD_STEP.Design : BUILD_STEP.Walls)}
          <Button key={step} type="submit" size="lg" once disabled={busy}>
            {busy && <SwatchFan icon="inline-start" />}
            {design ? nextLabel : last ? finishLabel : t("builder.nextFloor")}
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>
      </form>

    </Page>
  )
}
