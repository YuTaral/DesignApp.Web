import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { useQueryClient } from "@tanstack/react-query"
import { AlertTriangleIcon, ArrowLeftIcon, CheckIcon, ImageIcon, RulerIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"
import { generatePanorama, generateRoom, savePlan, usePlan, type Plan, type PlanShot, type RunPhoto } from "@/features/builder/api"
import { panoramaSpot, panoramaStartYaw } from "@/features/builder/panorama-spot"
import { isWallItem, useBuilderStore } from "@/features/builder/builder-store"
import { useProductImages } from "@/features/products/api"
import { ProductNav, ProductScreen } from "@/features/products/product-screen"
import { useProductSession } from "@/features/products/product-session"
import { CatalogPanel } from "@/features/builder/catalog-panel"
import { GenerateDialog } from "@/features/builder/generate-dialog"
import { usePhotoAi } from "@/features/builder/use-photo-ai"
import { Inspector } from "@/features/builder/inspector"
import { PlanCanvas } from "@/features/builder/plan-canvas"
import { ReplaceBanner } from "@/features/builder/replace-banner"
import { UndoButtons } from "@/features/builder/undo-buttons"
import { ViewHint } from "@/features/builder/view-hint"
import { objectBoxes, renderGuide, renderMaskPng, renderPanorama } from "@/features/builder/scene-3d"
import { View3d } from "@/features/builder/view-3d"
import { RoomView } from "@/features/builder/room-view"
import { ViewChoice } from "@/features/builder/view-choice"
import { useBuilderShortcuts } from "@/features/builder/use-builder-shortcuts"
import { WallView } from "@/features/builder/wall-view"
import { ViewStage, ViewTabs, type BuilderView } from "@/features/builder/view-tabs"
import { useRoom } from "@/features/rooms/api"
import { errorMessage, isMissing } from "@/lib/api"
import { AI_MODE, BUILDER, MESSAGES, PHOTO_LOOK, QUERY_KEYS, ROOM_TYPE_NAMES, ROUTES, type AiMode, type PhotoLook, type PhotoStyle } from "@/lib/constants"
import { RoomLoader } from "@/components/room-loader"
import { SwatchFan } from "@/components/swatch-fan"


/**
 * Route `/build/$planId`: step 3 of building a room. Windows, doors and common objects on the left; the floor plan, a
 * wall seen straight on (where windows and doors are placed) or the 3D view in the middle; the selected object or the
 * room on the right. Every change is saved shortly after it is made. Generate photo turns the 3D view into a realistic
 * photo, kept as a room whose photos open on the photos page; with `?replace=` (Edit in 3D on a design's page), the new
 * room replaces that room in its design.
 */
export function PlanPage() {
  const { planId } = useParams({ from: "/build/$planId" })
  const query = usePlan(planId)
  const { plan, load } = useBuilderStore()

  useEffect(() => {
    if (query.data) {
      load(query.data)
    }
  }, [query.data, load])

  if (query.isError) {
    return (
      <EmptyState
        look="page"
        tone="error"
        icon={AlertTriangleIcon}
        title={MESSAGES.planOpenFailed}
        text={MESSAGES.planMaybeDeleted}
        action={
          <Button size="lg" asChild>
            <Link to={ROUTES.designs}>My designs</Link>
          </Button>
        }
      />
    )
  }

  if (!plan || plan.id !== planId) {
    return (
      <div className="grid flex-1 place-items-center">
        <RoomLoader label="Opening the room" className="size-28 text-muted-foreground" />
      </div>
    )
  }

  return <Builder plan={plan} />
}

/**
 * The builder for a loaded plan.
 * @param props.plan - The room as shown.
 */
function Builder({ plan }: { plan: Plan }) {
  useProductImages(plan.items.flatMap((item) => (item.productId ? [item.productId] : [])))
  const [view, setView] = useState<BuilderView>("plan")
  // Room shape mode on the plan: the walls are edited instead of the objects.
  const [shaping, setShaping] = useState(false)
  const [wall, setWall] = useState<number>(plan.view)
  const { replace } = useSearch({ from: ROUTES.plan })
  // The room the next photos replace, while it still exists (a run replaces it once).
  const replacing = useRoom(replace).data
  const { saving, failed, gone, flush } = useAutosave(plan)
  const photoAi = usePhotoAi(plan)
  const make = usePhotoMaker(plan, flush, photoAi.sent, replacing?.id)
  const makePanorama = usePanoramaMaker(plan, flush, photoAi.sent, replacing?.id)
  const navigate = useNavigate()
  const [asking, setAsking] = useState(false)
  const uploading = useProductSession((state) => state.session !== null)
  const onUploadPage = useProductSession((state) => state.session !== null && state.page === "product")

  // The Upload screen belongs to this room: leaving the builder drops it.
  useEffect(() => () => useProductSession.setState({ session: null, page: "room" }), [])

  // Copy, paste, duplicate, delete and deselect by keyboard; off while the photo dialog is open.
  useBuilderShortcuts(asking || onUploadPage)
  const { selected, select } = useBuilderStore()
  const opening = plan.items[selected]
  const openingWall = opening && isWallItem(opening) ? opening.wall : null

  // Choosing a window or door shows its wall, where it is placed exactly (adjusted while rendering, when the
  // selection changes).
  const [shownFor, setShownFor] = useState({ selected, wall: openingWall })

  if (shownFor.selected !== selected || shownFor.wall !== openingWall) {
    setShownFor({ selected, wall: openingWall })

    if (openingWall !== null) {
      setWall(openingWall)
      setView("wall")
    }
  }

  /**
   * Opens a tab; on the Wall tab an object selected on the floor is let go, so the right column shows the wall's.
   * @param next - The tab.
   */
  const open = (next: BuilderView) => {
    if ((next === "wall" && opening && !isWallItem(opening)) || (next === "ceiling" && opening)) {
      select(-1)
    }

    // Room shape mode belongs to the plan: coming back (as Add a floor area in 3D does) shows the objects.
    if (next !== "plan") {
      setShaping(false)
    }

    setView(next)
  }

  /**
   * Shows another wall; a window or door selected on the wall left behind is let go.
   * @param next - The wall.
   */
  const showWall = (next: number) => {
    if (openingWall !== null && openingWall !== next) {
      select(-1)
    }

    setWall(next)
  }

  return (
    <>
    <ProductNav />
    <div inert={onUploadPage} className={cn("flex w-full flex-1 flex-col gap-4 px-3 py-4 transition-[transform,opacity,filter] duration-500 ease-out motion-reduce:transition-opacity lg:gap-3 lg:px-2 lg:flex-none lg:flex-row lg:overflow-hidden", onUploadPage && "pointer-events-none -translate-x-10 scale-[0.98] opacity-0 blur-sm", uploading ? "lg:h-[calc(100dvh-3.5rem-2.5rem-2px)]" : "lg:h-[calc(100dvh-3.5rem-1px)]")}>
      {/* On a phone the columns stack: the view first, then the objects to add, then the settings. */}
      <aside aria-label="Objects" className="order-2 rounded-2xl border bg-card p-4 shadow-soft lg:order-none lg:w-60 lg:p-3 lg:shrink-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
        <CatalogPanel plan={plan} wall={view === "wall" ? wall : null} roomObjects={view === "plan" || view === "wall"} />
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link to={ROUTES.build}>
              <ArrowLeftIcon data-icon="inline-start" />
              New room
            </Link>
          </Button>
          <h1 className="min-w-0 truncate font-sans text-sm font-medium tracking-normal">
            {plan.name || ROOM_TYPE_NAMES[plan.roomType]} · {plan.width} × {plan.length} m
          </h1>
          {/* A fixed width, so "Saving…", "Saved" and "Not saved" don't move the buttons beside it under the pointer. */}
          <span
            className={cn("flex w-20 shrink-0 items-center gap-1 text-xs", failed || gone ? "text-destructive" : "text-muted-foreground")}
            aria-live="polite"
            data-save-state={gone ? "gone" : failed ? "failed" : saving ? "saving" : "saved"}
          >
            {failed || gone ? (
              <AlertTriangleIcon className="size-3" aria-hidden />
            ) : saving ? (
              <SwatchFan className="size-3.5" />
            ) : (
              <CheckIcon className="size-3" aria-hidden />
            )}
            {gone ? "Deleted" : failed ? "Not saved" : saving ? "Saving…" : "Saved"}
          </span>
        </div>
        {replacing && <ReplaceBanner planId={plan.id} room={replacing} />}
        {/*
          Centred rows: the view's hint, undo and redo, Room shape (on the plan only) and Generate photo, then the tabs
          under them, right over the view. On a phone Room shape shows only its icon, so the row stays one line and the
          tabs don't move when it comes and goes.
        */}
        <div className="flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <ViewHint focus={view === "plan" && shaping ? "shape" : view} />
            <UndoButtons />
            {view === "plan" && (
              <Button
                variant={shaping ? "default" : "outline"}
                aria-pressed={shaping}
                data-shape-toggle
                onClick={() => {
                  select(-1)
                  setShaping(!shaping)
                }}
              >
                <RulerIcon data-icon="inline-start" />
                <span className="max-sm:sr-only">{shaping ? "Done shaping" : "Room shape"}</span>
              </Button>
            )}
            <Button disabled={plan.items.length === 0} onClick={() => setAsking(true)}>
              <ImageIcon data-icon="inline-start" />
              Generate photo
            </Button>
          </div>
          <ViewTabs view={view} onOpen={open} />
        </div>
        {/* The 3D view needs room for its 4:3 picture and the choices under it, which wrap on a phone. */}
        <div className={cn("relative min-h-80 flex-1 overflow-hidden rounded-2xl border bg-muted/40 p-2 shadow-soft lg:min-h-0", (view === "3d" || view === "ceiling") && "min-h-[28rem]", view === "3d" && "max-[430px]:min-h-[32rem]")}>
          <ViewStage view={view}>
            {view === "plan" ? (
              // The plan, and under it the view the photo takes (marked on the plan), as under the 3D view.
              <div className="flex size-full flex-col gap-3">
                <div className="min-h-0 flex-1">
                  <PlanCanvas
                    plan={plan}
                    shaping={shaping}
                    onWall={(next) => {
                      showWall(next)
                      open("wall")
                    }}
                  />
                </div>
                {!shaping && (
                  <div className="pb-2" data-plan-view-choice>
                    <ViewChoice plan={plan} place="view" />
                  </div>
                )}
              </div>
            ) : view === "wall" ? (
              <WallView plan={plan} wall={wall} onWall={showWall} />
            ) : view === "ceiling" ? (
              <View3d plan={plan} tilt={BUILDER.scene.ceilingTilt} />
            ) : (
              <RoomView key={plan.id} plan={plan} />
            )}
          </ViewStage>
        </div>
        {plan.items.length === 0 ? (
          <p className="text-xs text-muted-foreground">Add furniture to make a photo of the room.</p>
        ) : (
          photoAi.ai === AI_MODE.Real && (
            <p className="text-xs text-muted-foreground">
              Generate photo makes photos of the views you pick with the real AI (FLUX 3 Image Klein on fal.ai): about 1 cent each. Each is saved as a room, not analyzed until you ask.
            </p>
          )
        )}
      </section>

      <GenerateDialog
        open={asking}
        plan={plan}
        ai={photoAi.ai}
        onAi={photoAi.choose}
        onClose={() => setAsking(false)}
        make={make}
        makePanorama={makePanorama}
        onDone={(roomId, failures) => {
          if (failures.length > 0) {
            toast.error(MESSAGES.photosFailed(failures.length, failures[0]))
          }

          void navigate({ to: ROUTES.photos, params: { roomId } })
        }}
      />

      <aside aria-label="Inspector" className="order-3 rounded-2xl lg:order-none border bg-card p-4 shadow-soft lg:w-72 lg:p-3 lg:shrink-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
        <Inspector plan={plan} focus={view === "plan" && shaping ? "shape" : view} shownWall={view === "wall" ? wall : null} onShowWall={showWall} onPlan={() => open("plan")} />
      </aside>
    </div>
    <ProductScreen plan={plan} />
    </>
  )
}

/**
 * Saves the plan shortly after each change. A failed save is tried again every few seconds until it gets through
 * (the error is shown once); leaving the builder saves what is left at once, and closing the tab first asks while
 * changes aren't saved. A room deleted meanwhile (in another tab, or on another device) can't be saved: that is said
 * once, and its changes are let go, so nothing is tried again and leaving doesn't ask.
 * @param plan - The room as shown.
 * @returns Whether it is saving, whether the last save failed, whether the room was deleted, and `flush`, which saves
 *   now (resolves once saved, or at once for a deleted room).
 */
function useAutosave(plan: Plan) {
  const queryClient = useQueryClient()
  const { unsaved, saved } = useBuilderStore()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  // A new number after each failure, so the wait for the next try starts again.
  const [attempt, setAttempt] = useState(0)
  const [gone, setGone] = useState(false)
  const latest = useRef(plan)

  /**
   * Says that the room couldn't be saved, and why.
   * @param error - What went wrong.
   */
  const showFailure = (error: unknown) => {
    toast.error(`${MESSAGES.planSaveFailed} ${errorMessage(error)}`)
  }

  /**
   * Sends the plan as shown now.
   * @param changes - How many changes it holds.
   */
  const send = async (changes: number) => {
    const result = await savePlan(latest.current)

    queryClient.setQueryData(QUERY_KEYS.plan(result.id), result)
    saved(changes)
  }

  /**
   * Lets the changes go when the room was deleted meanwhile, saying so the first time.
   * @param error - Why the save failed.
   * @param changes - How many changes there are.
   * @returns Whether it was deleted.
   */
  const deleted = (error: unknown, changes: number) => {
    if (!isMissing(error)) {
      return false
    }

    if (!gone) {
      toast.error(MESSAGES.planGone, { duration: Infinity })
    }

    setGone(true)
    setFailed(false)
    saved(changes)

    return true
  }

  /** Saves the plan as shown now. */
  const flush = async () => {
    const changes = useBuilderStore.getState().unsaved

    if (changes === 0) {
      return
    }

    if (gone) {
      saved(changes)

      return
    }

    setSaving(true)

    try {
      await send(changes)
      setFailed(false)
    } catch (error) {
      if (deleted(error, changes)) {
        return
      }

      if (!failed) {
        showFailure(error)
      }

      setFailed(true)
      setAttempt((n) => n + 1)
      throw error
    } finally {
      setSaving(false)
    }
  }

  // The plan as shown now, for the saves to send.
  latest.current = plan

  useEffect(() => {
    if (unsaved === 0) {
      return
    }

    const timer = setTimeout(() => void flush().catch(() => {}), failed ? BUILDER.saveRetryMs : BUILDER.autosaveMs)

    return () => clearTimeout(timer)
    // flush reads the latest plan itself; a new change or a failed try restarts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unsaved, attempt])

  // Leaving the builder sends what isn't saved yet at once; closing or reloading the tab asks first while it isn't.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (useBuilderStore.getState().unsaved > 0) {
        event.preventDefault()
      }
    }

    window.addEventListener("beforeunload", warn)

    return () => {
      const changes = useBuilderStore.getState().unsaved

      window.removeEventListener("beforeunload", warn)

      if (changes > 0) {
        send(changes).catch((error) => {
          // A deleted room's changes have nowhere to go.
          if (!isMissing(error)) {
            showFailure(error)
          }
        })
      }
    }
    // Set up once: everything it reads is read when it runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { saving: !gone && (saving || unsaved > 0), failed, gone, flush }
}

/**
 * Makes the 360° view for Generate photo: saves the plan, draws the room's 360° 3D view from its clearest spot, and has
 * the AI make one photo of it, as a new room, or into a run's room (a Realistic run's, made after its views), copying
 * every object from the view of its first photo. A Realistic one is drawn as a flat layout sketch; either way the
 * photo's colors are brought back to the room as planned by the masks, so every view of a run shows the same colors.
 * @param plan - The room.
 * @param flush - Saves the plan now.
 * @param ai - The AI to make it with; missing for the room's own.
 * @param replaces - The room the new room replaces in its design; missing to add a room.
 * @returns The function that makes the 360° photo.
 */
function usePanoramaMaker(plan: Plan, flush: () => Promise<void>, ai?: AiMode, replaces?: string) {
  return async (style: PhotoStyle, instructions: string, look: PhotoLook, into?: { roomId: string; reference: PlanShot }) => {
    const spot = panoramaSpot(plan)
    const startYaw = panoramaStartYaw(plan, spot)
    const realistic = look === PHOTO_LOOK.Realistic
    const run = {
      look,
      replaces: into ? undefined : replaces,
      roomId: into?.roomId,
      referenceBoxes: into && objectBoxes({ ...plan, ...into.reference }),
      ai,
    }

    await flush()
    const { guide, masks, boxes } = await renderPanorama(plan, spot, realistic)

    return generatePanorama(plan.id, guide, boxes, spot, startYaw, style, instructions, run, masks)
  }
}

/**
 * Makes one photo for Generate photo: saves the plan, draws the 3D view of the chosen view and its object masks, and has
 * the AI make a photo of it in the chosen style, as a new room, its colors brought back to the plan's by the masks; a
 * run's later photos send where each object is in its first photo, for the AI to copy them from it. The plan keeps its
 * own view. A Realistic photo's 3D view is drawn as a flat layout sketch.
 * @param plan - The room.
 * @param flush - Saves the plan now.
 * @param ai - The AI to make it with; missing for the room's own.
 * @param replaces - The room a run's new room replaces in its design; missing to add a room.
 * @returns The function that makes a photo of one view.
 */
function usePhotoMaker(plan: Plan, flush: () => Promise<void>, ai?: AiMode, replaces?: string) {
  return async (shot: PlanShot, style: PhotoStyle, instructions: string, photos: RunPhoto) => {
    const seen = { ...plan, ...shot }
    const realistic = photos.look === PHOTO_LOOK.Realistic
    // Only a run's first photo makes the room, which replaces the old one.
    const run = {
      roomId: photos.roomId,
      note: photos.note,
      replaces: photos.roomId ? undefined : replaces,
      referenceBoxes: photos.reference && objectBoxes({ ...plan, ...photos.reference }),
      look: photos.look,
      ai,
    }

    await flush()
    const guide = await renderGuide(seen, realistic)
    const masks = await renderMaskPng(seen)

    // Each object's box in the view keeps the image model to the plan's layout (it kept sizes and places better so).
    return generateRoom(plan.id, guide, style, instructions, photos.seed, objectBoxes(seen), shot, run, masks)
  }
}
