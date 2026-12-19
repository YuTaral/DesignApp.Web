import { useEffect, useState } from "react"
import { ImageIcon, Rotate3dIcon } from "lucide-react"
import { cn } from "cn"

import { StepHeading } from "@/components/step-heading"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { PhotoTake, Room } from "@/features/rooms/types"
import { apiUrl, errorMessage, getJson } from "@/lib/api"
import { AiSwitch } from "@/features/upload/ai-switch"
import { useAiAvailability } from "@/features/rooms/api"
import { useBusyWhile } from "@/stores/busy-store"
import { AI_MODE, API, BUILDER, PHOTO_LOOK, PHOTO_STYLE, PHOTO_STYLE_NAMES, ROOM_TYPE_NAMES, type AiMode, type PhotoLook, type PhotoStyle } from "@/lib/constants"
import type { Plan, PlanShot, RunPhoto } from "../types"
import { keyOf, viewName, type Made, type Picture } from "../scene/generate-views"
import { usesStyledKitchenPanorama } from "./kitchen-panorama"
import { PhotoPaletteChoice } from "./photo-palette-choice"
import { PHOTO_PALETTES, type PhotoColors } from "./photo-palettes"
import { PhotoResults, type PhotoResult } from "./photo-results"
import { PhotoStyleChoice } from "./photo-style-choice"
import { cameraPlaces, cameraSpotOf, walls } from "../room/room-outline"
import { drawViewPictures } from "../scene/renders-3d"
import { ViewPicker } from "../views/view-picker"
import { t } from "@/lib/i18n"

/**
 * Automatic photos share a measured temporary layout, style and palette. Manual and suggested rooms
 * save the captured 3D pixels directly, or with the real AI picked, get a realistic photo of each view as built.
 * @param props.open - Whether it is shown.
 * @param props.automatic - Start the new room with photo styles visible.
 * @param props.plan - The room.
 * @param props.ai - The AI that makes the photos (Development: the fake or the real one).
 * @param props.onAi - Picks the other AI.
 * @param props.onClose - Closes it.
 * @param props.replacing - The room has photos, which the new ones replace.
 * @param props.make - Makes one photo of a view (saving the room first): the run's first makes the room, the others
 * (with its id, and the view of the first, their reference) are added to it.
 * @param props.makePanorama - Makes the room's 360° photo (saving the room first), as a new room, or into a run's room
 * (with its id and the view of its first photo, its reference).
 * @param props.onDone - Opens the photos' room, with why any photos couldn't be made.
 */
export function GenerateDialog({
  open,
  automatic,
  plan,
  ai,
  onAi,
  onClose,
  replacing,
  make,
  makePanorama,
  onDone,
}: {
  open: boolean
  automatic?: boolean
  plan: Plan
  ai: AiMode
  onAi: (mode: AiMode) => void
  onClose: () => void
  replacing?: boolean
  make: (shot: PlanShot, style: PhotoStyle, instructions: string, photos: RunPhoto, palette?: PhotoColors) => Promise<Room>
  makePanorama: (style: PhotoStyle, instructions: string, look: PhotoLook, into?: { roomId: string; reference: PlanShot }, palette?: PhotoColors) => Promise<Room>
  onDone: (roomId: string, failures: string[]) => void
}) {
  const [style, setStyle] = useState<PhotoStyle>(PHOTO_STYLE.Modern)
  const [palette, setPalette] = useState(PHOTO_PALETTES[0])
  const canChooseAi = useAiAvailability().data?.canChoose === true
  const real = ai === AI_MODE.Real
  const look = automatic ? PHOTO_LOOK.Automatic : real && canChooseAi ? PHOTO_LOOK.Realistic : PHOTO_LOOK.Render
  const [instructions, setInstructions] = useState("")
  // The pictures drawn so far, whether they all are, and whether drawing them failed (no WebGL, say: then no photo can
  // be made either, as each is made from the same 3D view).
  const [pictures, setPictures] = useState<Picture[]>([])
  const [drawn, setDrawn] = useState(false)
  const [failed, setFailed] = useState(false)
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [made, setMade] = useState<Made[] | null>(null)
  // The 360° view: picked or not, and while photos are made, how it is going.
  const [panorama, setPanorama] = useState(false)
  const [panoramaState, setPanoramaState] = useState<"waiting" | "making" | "done" | "failed" | null>(null)
  const [panoramaError, setPanoramaError] = useState("")
  const [panoramaUrl, setPanoramaUrl] = useState<string>()
  // All made, and the last one is being shown for a moment before the photo page opens.
  const [finishing, setFinishing] = useState(false)
  const making = finishing || (made?.some((m) => m.state === "making") ?? false) || panoramaState === "making" || panoramaState === "waiting"
  const shots = walls(plan).flatMap((wall) => cameraPlaces(!!cameraSpotOf(plan)).map((corner) => ({ view: wall.index, corner })))
  const count = chosen.size + (panorama ? 1 : 0)
  const total = (made?.length ?? 0) + (panoramaState ? 1 : 0)
  const readyCount = (made?.filter((m) => m.state === "done").length ?? 0) + (panoramaState === "done" ? 1 : 0)
  const styledPanorama = usesStyledKitchenPanorama(plan, look)
  const cents = chosen.size + (panorama && !styledPanorama ? BUILDER.panoramaCents : 0)
  const render = look === PHOTO_LOOK.Render

  const results: PhotoResult[] = (made ?? []).map((m) => ({
    key: keyOf(m.picture.shot), name: viewName(plan, m.picture.shot), state: m.state, preview: m.picture.url,
    url: m.state === "done" ? m.url : undefined, error: m.state === "failed" ? m.error : undefined,
  }))

  if (panoramaState) {
    // A direct 360° capture is made first, so it leads; an automatic one copies the views, so it comes last.
    results[render ? "unshift" : "push"]({
      key: "360", name: "360° view", state: panoramaState, url: panoramaUrl,
      // It has no picture of its own: the room's view stands in until it is made.
      preview: (pictures.find((p) => keyOf(p.shot) === keyOf(plan)) ?? pictures[0])?.url, error: panoramaError, around: true,
    })
  }

  /**
   * What a photo is, for its room's list of photos: its view's name, and its style when not as planned.
   * @param picture - The view.
   */
  const noteOf = (picture: Picture) => {
    return !automatic || style === PHOTO_STYLE.AsBuilt ? viewName(plan, picture.shot) : `${viewName(plan, picture.shot)} · ${PHOTO_STYLE_NAMES[style].name}`
  }

  /**
   * Makes a photo of every picked view, as one room: the first that is made makes the room, then the others go into it,
   * a few at a time. A direct 360° capture comes first. Automatic panoramas are generated last, into the
   * views' room, copying from the first. When at least one is made, the room's photo page opens.
   */
  const start = async () => {
    const picked = pictures.filter((p) => chosen.has(keyOf(p.shot)))
    const failures: string[] = []
    const seed = Math.floor(Math.random() * BUILDER.maxRunSeed)
    const runLook = look
    // Automatic panoramas use the first successful photo as their reference.
    const panoramaFirst = panorama && render
    const panoramaLast = panorama && !panoramaFirst
    const runStyle = automatic ? style : PHOTO_STYLE.AsBuilt
    const runInstructions = automatic ? instructions : ""
    const runColors = automatic ? palette.colors : undefined
    let roomId: string | undefined
    let reference: PlanShot | undefined
    let next = 0
    const show = (result: Made) => setMade((all) => all?.map((m) => (keyOf(m.picture.shot) === keyOf(result.picture.shot) ? result : m)) ?? null)
    /** A made photo's address, found by its note; without it the photo still counts as made. */
    const photoOf = async (id: string, note: string) => {
      try {
        const takes = await getJson<PhotoTake[]>(API.roomTakes(id), undefined, "no-store")
        const take = takes.findLast((t) => t.note === note)

        return take && apiUrl(take.photoUrl)
      } catch {
        return undefined
      }
    }
    const makeOne = async (picture: Picture) => {
      try {
        const room = await make(picture.shot, runStyle, runInstructions, {
          roomId, note: render ? viewName(plan, picture.shot) : noteOf(picture), seed, reference, look: runLook,
        }, runColors)

        // The first photo made is the room's, and the reference of the others (unless the 360° view made the room).
        if (!panoramaFirst) {
          reference ??= picture.shot
        }

        roomId ??= room.id
        show({ picture, state: "done", room, url: await photoOf(room.id, render ? viewName(plan, picture.shot) : noteOf(picture)) })
      } catch (error) {
        failures.push(errorMessage(error))
        show({ picture, state: "failed", error: errorMessage(error) })
      }
    }
    const worker = async () => {
      while (next < picked.length) {
        await makeOne(picked[next++])
      }
    }
    const makeTheWholeRoom = async () => {
      const into = roomId !== undefined && reference ? { roomId, reference } : undefined

      setPanoramaState("making")

      try {
        const room = await makePanorama(runStyle, runInstructions, runLook, into, runColors)

        roomId ??= room.id
        setPanoramaUrl(room.panorama ? apiUrl(room.photoUrl) : undefined)
        setPanoramaState("done")
      } catch (error) {
        failures.push(errorMessage(error))
        setPanoramaError(errorMessage(error))
        setPanoramaState("failed")
      }
    }

    setPanoramaUrl(undefined)
    setPanoramaError("")
    setMade(picked.map((picture) => ({ picture, state: "making" })))
    // The 360° view's tile is there from the start.
    setPanoramaState(panorama ? "waiting" : null)

    if (panoramaFirst) {
      await makeTheWholeRoom()
    }

    while (roomId === undefined && next < picked.length) {
      await makeOne(picked[next++])
    }

    await Promise.all(Array.from({ length: Math.min(BUILDER.photosAtOnce, picked.length - next) }, worker))

    if (panoramaLast) {
      await makeTheWholeRoom()
    }

    if (roomId !== undefined) {
      setFinishing(true)
      await new Promise((resolve) => window.setTimeout(resolve, BUILDER.photoRevealMs))
      setFinishing(false)
      setMade(null)
      setPanoramaState(null)
      setPictures([])
      onDone(roomId, failures)
    }
  }

  /** Closes the dialog (not while photos are made); the next opening starts from the views again. */
  const close = () => {
    if (making) {
      return
    }

    setMade(null)
    setPanoramaState(null)
    setPictures([])
    onClose()
  }

  // The loading indicator holds the app while the views are drawn, so the dialog shows complete and nothing is clicked half-drawn.
  useBusyWhile(open && !made && !drawn && !failed)

  // The pictures are drawn one by one when the dialog opens (from the room as it is then, so it opens at once and fills
  // in), and the room's own view is picked.
  useEffect(() => {
    if (!open || made) {
      return
    }

    let stopped = false

    setPictures([])
    setDrawn(false)
    setFailed(false)
    setChosen(new Set([keyOf(plan)]))
    drawViewPictures(plan, shots, BUILDER.viewPictureWidth, (picture) => setPictures((all) => [...all, picture]), () => stopped)
      .catch(() => !stopped && setFailed(true))
      .finally(() => !stopped && setDrawn(true))

    return () => {
      stopped = true
    }
    // Drawn once per opening: the room can't change while the dialog is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent
        className="max-h-[92dvh] grid-cols-1 scroll-pb-24 overflow-y-auto [--dialog-pad:--spacing(3)] sm:max-w-4xl sm:[--dialog-pad:--spacing(6)]"
        data-generate-dialog
        closable={!making}
        onOpenAutoFocus={(event) => {
          const target = render ? "[data-generate-cancel]" : "[data-photo-style][aria-checked=true]"

          event.preventDefault()
          ;(event.currentTarget as HTMLElement).querySelector<HTMLElement>(target)?.focus({ preventScroll: true })
        }}
      >
        {made ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {!making ? t("builder.genFailedTitle") : finishing ? t("builder.genReadyTitle") : t(total === 1 ? "builder.genCreatingOne" : "builder.genCreatingMany")}
              </DialogTitle>
              <DialogDescription>
                {!making
                  ? t("builder.genTryAgain")
                  : finishing
                    ? t("builder.genOpening")
                    : t("builder.genWaiting")}
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-3">
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-label={t("builder.photosMade")}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={readyCount}
              >
                <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${total ? (readyCount / total) * 100 : 0}%` }} />
              </div>
              <p className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums" role="status" data-results-count>
                {t("builder.readyOfTotal", { ready: readyCount, total })}
              </p>
            </div>
            <PhotoResults photos={results} />
            {!making && (
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setMade(null)
                    setPanoramaState(null)
                  }}
                >
                  {t("builder.backToTheViews")}
                </Button>
                <Button onClick={close}>
                  {t("builder.close")}
                </Button>
              </DialogFooter>
            )}
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{t("builder.makePhotosOfThe")}</DialogTitle>
              <DialogDescription>
                {render ? t("builder.genRenderText")
                  : !automatic ? t("builder.genRealisticText")
                  : t("builder.genAutomaticText", { room: ROOM_TYPE_NAMES[plan.roomType].toLowerCase() })}
              </DialogDescription>
            </DialogHeader>
            {automatic && (
              <>
                <section aria-label={t("builder.style")} className="space-y-2">
                  <StepHeading number={1}>{t("builder.style")}</StepHeading>
                  <PhotoStyleChoice value={style} onPick={setStyle} />
                </section>
                <section className="space-y-3 border-t pt-5" aria-label={t("builder.colorPalette")}>
                  <StepHeading number={2}>{t("builder.colorPalette")}</StepHeading>
                  <p className="text-sm text-muted-foreground">{t("builder.chooseAPaletteFor")}</p>
                  <PhotoPaletteChoice value={palette} onPick={setPalette} />
                  <AiSwitch value={ai} onChange={onAi} variant="row" />
                </section>
              </>
            )}
            {!automatic && <AiSwitch value={ai} onChange={onAi} variant="row" fakeNote="the 3D view as it is" />}
            <section className="space-y-3 border-t pt-5">
              <ViewPicker
                plan={plan}
                shots={shots}
                pictures={pictures}
                drawn={drawn}
                failed={failed}
                chosen={chosen}
                onChoose={setChosen}
                heading={<StepHeading number={automatic ? 3 : 1}>{t("builder.pickTheViews")}</StepHeading>}
              />
              <button
                type="button"
                role="checkbox"
                aria-checked={panorama}
                onClick={() => setPanorama(!panorama)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  panorama ? "border-primary bg-accent/40" : "hover:bg-muted/60"
                )}
                data-panorama-choice
              >
                <Rotate3dIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium">{t("builder.addA360View")}</span>
                  <span className="block text-xs text-muted-foreground">
                    {t(automatic && real ? "builder.hostedPanoramaView" : styledPanorama ? "builder.styledKitchenPanorama" : automatic ? "builder.automaticPanoramaGeometry" : "builder.onePhotoOfThe")}
                  </span>
                </span>
              </button>
            </section>
            {automatic && (
              <section className="space-y-3 border-t pt-5" aria-label={t("builder.details")}>
                <StepHeading number={4} hint={t("builder.optional")}>
                  {t("builder.fineTune")}
                </StepHeading>
                <div className="space-y-1.5">
                  <Label htmlFor="photo-instructions">{t("builder.anythingElseForThe")}</Label>
                  <Textarea
                    id="photo-instructions"
                    rows={2}
                    value={instructions}
                    maxLength={BUILDER.instructionsLength}
                    placeholder={t("builder.suchAsWarmEvening")}
                    onChange={(event) => setInstructions(event.target.value)}
                  />
                </div>
              </section>
            )}
            {/* Pinned to the dialog's bottom, so Generate stays in reach however long the choices above it are. */}
            <DialogFooter pinned className="items-center sm:justify-between">
              <p className="text-xs text-muted-foreground" data-photo-cost>
                {panorama && automatic && real
                  ? t("builder.hostedPanoramaCost")
                  : panorama && styledPanorama && chosen.size === 0
                  ? t("builder.styledPanoramaFree")
                  : render
                  ? t("builder.genFree")
                  : real
                    ? t("builder.genCost", { count: cents })
                    : t("builder.genTest")}
                {replacing && <span className="block font-medium text-foreground" data-photo-replaces>{t("builder.theseReplaceTheRoom")}</span>}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={close} data-generate-cancel>
                  {t("builder.cancel")}
                </Button>
                <Button once disabled={count === 0 || !drawn || failed} onClick={() => void start()} data-generate-confirm>
                  <ImageIcon data-icon="inline-start" />
                  {count <= 1 ? t("builder.generatePhoto") : t("builder.generateN", { count })}
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
