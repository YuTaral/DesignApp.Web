import { useEffect, useState } from "react"
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router"
import { AlertTriangleIcon, CheckIcon, ImageIcon, RulerIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"

import { EmptyState } from "@/components/empty-state"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { Button } from "@/components/ui/button"
import { useDiscardUnfinished } from "@/features/builder/hooks/use-discard-unfinished"
import { useDesign } from "@/features/designs/api"
import { ConfirmDialog } from "@/features/designs/components"
import { usePlan } from "@/features/builder/api"
import type { Plan } from "@/features/builder/types"
import { isWallItem, useBuilderStore } from "@/features/builder/room/builder-store"
import { useProductImages } from "@/features/products/api"
import { ProductNav, ProductScreen } from "@/features/products/product-screen"
import { useProductSession } from "@/features/products/product-session"
import { CatalogPanel } from "@/features/builder/catalog/catalog-panel"
import { useAccount } from "@/features/account/api"
import { usePlanSummaries } from "@/features/floors/api"
import { GenerateDialog } from "@/features/builder/photo/generate-dialog"
import { usePhotoAi } from "@/features/builder/hooks/use-photo-ai"
import { useAutosave } from "@/features/builder/hooks/use-autosave"
import { usePanoramaMaker, usePhotoMaker } from "@/features/builder/hooks/use-photo-makers"
import { Inspector } from "@/features/builder/inspector/inspector"
import { PlanCanvas } from "@/features/builder/views/plan-canvas"
import { UndoButtons } from "@/features/builder/views/undo-buttons"
import { ViewHint } from "@/features/builder/views/view-hint"
import { View3d } from "@/features/builder/views/view-3d"
import { RoomView } from "@/features/builder/views/room-view"
import { ViewChoice } from "@/features/builder/views/view-choice"
import { useBuilderShortcuts } from "@/features/builder/hooks/use-builder-shortcuts"
import { WallView } from "@/features/builder/views/wall-view"
import { ViewStage, ViewTabs, type BuilderView } from "@/features/builder/views/view-tabs"
import { AI_MODE, BUILD_KIND, BUILDER, MESSAGES, ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"
import { useFloors } from "@/features/floors/api"
import { LoaderCard } from "@/components/loader-card"
import { PaintFirst } from "@/components/paint-first"
import { SwatchFan } from "@/components/swatch-fan"


/**
 * Route `/build/$planId`: step 3 of building a room. Windows, doors and common objects on the left; the floor plan, a
 * wall seen straight on (where windows and doors are placed) or the 3D view in the middle; the selected object or the
 * room on the right. Every change is saved shortly after it is made. Generate photo turns the 3D view into a realistic
 * photo, kept as a room whose photos open on the photos page; in a saved design they replace the
 * room's earlier ones.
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
        <LoaderCard label="Opening the room" />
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
  const floor = useFloors().data?.find((f) => f.rooms.some((room) => room.planId === plan.id))
  const signedIn = useAccount().data?.signedIn === true
  const design = useDesign(signedIn ? (floor?.designId ?? plan.designId ?? undefined) : undefined).data
  const leaving = useDiscardUnfinished(plan.id)
  const [view, setView] = useState<BuilderView>("plan")
  // Room shape mode on the plan: the walls are edited instead of the objects.
  const [shaping, setShaping] = useState(false)
  const [wall, setWall] = useState<number>(plan.view)
  const { automatic } = useSearch({ from: ROUTES.plan })
  // Saved rooms keep only their latest photos, so new ones replace any there are.
  const replacing = usePlanSummaries(signedIn).data?.some((p) => p.id === plan.id && p.photos > 0) === true
  const { saving, failed, gone, flush } = useAutosave(plan)
  const photoAi = usePhotoAi(plan)
  const make = usePhotoMaker(plan, flush, photoAi.sent)
  const makePanorama = usePanoramaMaker(plan, flush, photoAi.sent)
  const navigate = useNavigate()
  // Consume the handoff once so refreshing the plan or returning from photos opens the editor.
  const [automaticEntry] = useState(automatic === true)
  // Adding objects after closing Automatic switches the room to exact, user-designed views.
  const autoDesign = automaticEntry && plan.items.length === 0
  const [asking, setAsking] = useState(autoDesign)
  // Coming from Automatic, the editor stays out of sight until the dialog is first closed.
  const [covered, setCovered] = useState(autoDesign)

  useEffect(() => {
    if (automatic) {
      void navigate({ to: ROUTES.plan, params: { planId: plan.id }, search: {}, replace: true })
    }
  }, [automatic, navigate, plan.id])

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
    <ConfirmDialog
      open={leaving.asking}
      onOpenChange={(open) => !open && leaving.stay()}
      title={MESSAGES.discardRoomTitle}
      text={MESSAGES.discardRoomText}
      action="Discard room"
      pending={false}
      onConfirm={() => {
        void leaving.discard()
      }}
    />
    <ProductNav />
    <div inert={onUploadPage} className={cn("flex w-full flex-1 flex-col gap-4 px-3 py-4 transition-[transform,opacity,filter] duration-500 ease-out motion-reduce:transition-opacity lg:gap-3 lg:px-2 lg:flex-none lg:flex-row lg:overflow-hidden", onUploadPage && "pointer-events-none -translate-x-10 scale-[0.98] opacity-0 blur-sm", covered && "invisible", uploading ? "lg:h-[calc(100dvh-3.5rem-2.5rem-2px)]" : "lg:h-[calc(100dvh-3.5rem-1px)]")}>
      {/* On phones keep selections and wall and ceiling settings next to the view, ahead of the long catalog. */}
      <aside aria-label="Objects" className="order-2 rounded-2xl border bg-card p-4 shadow-soft lg:order-none lg:w-60 lg:p-3 lg:shrink-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
        <CatalogPanel plan={plan} wall={view === "wall" ? wall : null} roomObjects={view === "plan" || view === "wall"} />
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Breadcrumbs trailing>
            {design ? (
              <Link to={ROUTES.designs}>My designs</Link>
            ) : (
              <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Room }} data-builder-back={floor ? undefined : ""}>
                Builder
              </Link>
            )}
            {design && (
              <Link to={ROUTES.design} params={{ designId: design.id }} data-builder-back={floor ? undefined : ""}>
                {design.name}
              </Link>
            )}
            {floor && (
              <Link to={ROUTES.design} params={{ designId: floor.designId }} search={{ floor: floor.id }} data-builder-back="">
                {floor.name}
              </Link>
            )}
          </Breadcrumbs>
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
            <Button disabled={!autoDesign && plan.items.length === 0} onClick={() => setAsking(true)}>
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
              <PaintFirst label="Opening the wall view">
                <WallView plan={plan} wall={wall} onWall={showWall} />
              </PaintFirst>
            ) : view === "ceiling" ? (
              <PaintFirst label="Opening the ceiling view">
                <View3d plan={plan} tilt={BUILDER.scene.ceilingTilt} />
              </PaintFirst>
            ) : (
              <RoomView key={plan.id} plan={plan} />
            )}
          </ViewStage>
        </div>
        <p className="text-xs text-muted-foreground">
          {autoDesign ? "Automatic design adds furniture to the photos. Place an object to use your own 3D layout instead."
            : plan.items.length === 0 ? "Add furniture to save a view of the room."
            : photoAi.sent === AI_MODE.Real ? "Photograph the selected 3D views with the real AI." : "Save the selected 3D views for free."}
        </p>
      </section>

      <GenerateDialog
        open={asking}
        automatic={autoDesign}
        plan={plan}
        ai={photoAi.ai}
        onAi={photoAi.choose}
        onClose={() => {
          setAsking(false)
          setCovered(false)
        }}
        replacing={replacing}
        make={make}
        makePanorama={makePanorama}
        onDone={(roomId, failures) => {
          if (failures.length > 0) {
            toast.error(MESSAGES.photosFailed(failures.length, failures[0]))
          }

          void navigate({ to: ROUTES.photos, params: { roomId } })
        }}
      />

      <aside aria-label="Inspector" className={cn("rounded-2xl border bg-card p-4 shadow-soft lg:order-none lg:w-72 lg:p-3 lg:shrink-0 lg:overflow-y-auto lg:[scrollbar-gutter:stable]",
        opening || view === "wall" || view === "ceiling" ? "order-1" : "order-3")}>
        <Inspector plan={plan} focus={view === "plan" && shaping ? "shape" : view} shownWall={view === "wall" ? wall : null} onShowWall={showWall} onPlan={() => open("plan")} />
      </aside>
    </div>
    <ProductScreen plan={plan} />
    </>
  )
}
