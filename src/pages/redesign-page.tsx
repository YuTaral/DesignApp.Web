import { useRef, useState } from "react"
import { Link, useSearch } from "@tanstack/react-router"
import { useMutation } from "@tanstack/react-query"
import { cn } from "cn"
import { DownloadIcon, ImageOffIcon, ImagePlusIcon, WandSparklesIcon } from "lucide-react"
import { AnimatePresence, motion, MotionConfig } from "motion/react"
import { toast } from "sonner"

import { EmptyState } from "@/components/empty-state"
import { Page, PageTitle } from "@/components/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useRedesign } from "@/features/redesign/api"
import { BeforeAfter } from "@/features/redesign/before-after"
import { noteOf, type RedesignPrefill } from "@/features/redesign/choices"
import { useChoices } from "@/features/redesign/use-choices"
import { RedesignOptions } from "@/features/redesign/redesign-options"
import { Redesigning } from "@/features/redesign/redesigning"
import { SaveToDesign } from "@/features/redesign/save-to-design"
import { useOpenInRedesign } from "@/features/redesign/use-open-in-redesign"
import { uploadRoom, useAiAvailability, useRoom, useRoomTakes } from "@/features/rooms/api"
import type { PhotoTake, Room } from "@/features/rooms/types"
import { AiSwitch } from "@/features/upload/ai-switch"
import { PhotoDropzone } from "@/features/upload/photo-dropzone"
import { useAiChoice } from "@/features/upload/use-ai-choice"
import { apiUrl, errorMessage } from "@/lib/api"
import { AI_MODE, ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** How a step of the page comes in and leaves. */
const step = {
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } },
  exit: { opacity: 0, y: -12, filter: "blur(6px)" },
  transition: { duration: 0.4, ease: "easeOut" as const },
}

/**
 * Route `/redesign`: a photo of a real room, redesigned by the AI. First the photo (a file or the camera), then, with
 * `?room=` in the address, the photo beside what to change; the results compare with the photo as it was.
 */
export function RedesignPage() {
  const { room: roomId, ...prefill } = useSearch({ from: ROUTES.redesign })

  return (
    <MotionConfig reducedMotion="user">
      <Page>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={roomId ?? "start"} {...step}>
            {roomId ? <Studio roomId={roomId} prefill={prefill} /> : <Start />}
          </motion.div>
        </AnimatePresence>
      </Page>
    </MotionConfig>
  )
}

/** The first step: the page's title and the place to drop, choose or take the photo. */
function Start() {
  const openInRedesign = useOpenInRedesign()
  const availability = useAiAvailability().data
  const [ai, setAi] = useAiChoice(availability)
  const [progress, setProgress] = useState<number | null>(null)
  const abort = useRef<AbortController | null>(null)
  const upload = useMutation({
    mutationFn: (file: File) => {
      abort.current = new AbortController()

      return uploadRoom(file, { onProgress: setProgress, signal: abort.current.signal, ai: availability?.canChoose ? ai : undefined })
    },
    onMutate: () => {
      setProgress(0)
    },
    onSuccess: (room) => openInRedesign(room),
    onError: (error) => {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error(errorMessage(error))
      }
    },
    onSettled: () => {
      setProgress(null)
    },
  })

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageTitle className="mx-auto text-center" eyebrow={t("redesign.eyebrow")} title={t("redesign.title")} description={t("redesign.description")} />
      <PhotoDropzone onSelect={(file) => upload.mutate(file)} progress={progress} onCancel={() => abort.current?.abort()} />
      {availability?.canChoose && ai && (
        <div className="flex justify-center">
          <AiSwitch value={ai} onChange={setAi} />
        </div>
      )}
    </div>
  )
}

/**
 * The second step, once the uploaded photo's room and its photos are loaded.
 * @param props.roomId - The uploaded photo's room.
 * @param props.prefill - What to start the choices with (a library photo's room type, style and colors).
 */
function Studio({ roomId, prefill }: { roomId: string; prefill: RedesignPrefill }) {
  const room = useRoom(roomId)
  const takes = useRoomTakes(roomId)

  if (room.isError || takes.isError) {
    return (
      <EmptyState look="page" icon={ImageOffIcon} title={t("redesign.missing")} text={t("redesign.missingText")}
        action={<Button size="lg" asChild><Link to={ROUTES.redesign} search={{}}>{t("redesign.newPhoto")}</Link></Button>} />
    )
  }

  if (!room.data || !takes.data) {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Skeleton className="min-h-80 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    )
  }

  return <StudioView room={room.data} takes={takes.data} prefill={prefill} />
}

/**
 * The photo (or the comparison, once there is a result) with its versions, beside what to change.
 * @param props.room - The room.
 * @param props.takes - Its photos: none yet, or the photo as uploaded and then the redesigns.
 * @param props.prefill - What to start the choices with.
 */
function StudioView({ room, takes, prefill }: { room: Room; takes: PhotoTake[]; prefill: RedesignPrefill }) {
  const stage = useRef<HTMLElement>(null)
  const [choices, setChoices] = useChoices(room.id, prefill)
  const [shownId, setShownId] = useState<string | null>(null)
  const [fromShown, setFromShown] = useState(true)
  const redesign = useRedesign(room.id)
  const availability = useAiAvailability().data
  const original = takes[0]
  const shown = takes.find((take) => take.id === shownId) ?? takes[takes.length - 1]
  const result = shown && shown.id !== original?.id ? shown : null
  const photo = apiUrl(original ? original.photoUrl : room.photoUrl)
  const asksForChange = Boolean(choices.style || choices.palette || choices.words.trim())
  const missing = !choices.roomType ? t("redesign.needRoomType") : !asksForChange ? t("redesign.needChange") : null
  const name = choices.roomType ? ROOM_TYPE_NAMES[choices.roomType] : t("nav.redesign")

  const submit = () => {
    if (!choices.roomType || missing || redesign.isPending) {
      return
    }

    stage.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
    redesign.mutate(
      {
        takeId: result && fromShown ? result.id : undefined,
        roomType: choices.roomType,
        style: choices.style ?? undefined,
        palette: choices.palette?.colors.join(","),
        instructions: choices.words.trim(),
        note: noteOf(choices),
      },
      {
        onSuccess: (take) => setShownId(take.id),
        onError: (error) => toast.error(errorMessage(error)),
      }
    )
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8" data-redesign-studio>
      <section ref={stage} className="min-w-0 scroll-mt-20 space-y-4" aria-label={t("redesign.title")}>
        <div className="flex justify-center">
          <div className="relative w-fit max-w-full">
            {result ? (
              <BeforeAfter before={photo} after={apiUrl(result.photoUrl)} />
            ) : (
              <img src={photo} alt={t("redesign.original")} className="block max-h-[70dvh] max-w-full rounded-2xl border bg-muted shadow-float" data-redesign-photo />
            )}
            <AnimatePresence>{redesign.isPending && <Redesigning />}</AnimatePresence>
          </div>
        </div>
        {takes.length > 1 && (
          <div>
            <p className="mb-2 text-center text-xs font-medium text-muted-foreground">{t("redesign.versions")}</p>
            <ul className="flex flex-wrap justify-center gap-2" data-redesign-versions>
              <AnimatePresence initial={false}>
                {takes.map((take, index) => {
                  const label = index === 0 ? t("redesign.original") : t("redesign.version", { number: index })

                  return (
                    <motion.li key={take.id} layout initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: "spring", stiffness: 380, damping: 26 }}>
                      <button type="button" aria-pressed={take.id === shown?.id} aria-label={take.note ? `${label}: ${take.note}` : label}
                        title={take.note || label} disabled={redesign.isPending} onClick={() => setShownId(take.id)}
                        className={cn("block overflow-hidden rounded-xl border-2 outline-none transition-all hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                          take.id === shown?.id ? "border-primary shadow-float" : "border-transparent opacity-75 hover:opacity-100")}>
                        <img src={apiUrl(take.photoUrl)} alt="" className="h-16 w-20 object-cover" loading="lazy" decoding="async" />
                      </button>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          </div>
        )}
        <AnimatePresence initial={false}>
          {result && !redesign.isPending && (
            <motion.div key="actions" {...step} className="mx-auto max-w-md space-y-2 rounded-2xl border bg-card p-4 shadow-soft" data-redesign-result>
              {result.note && <p className="text-center text-sm text-pretty break-words">{result.note}</p>}
              <SaveToDesign roomId={room.id} takeId={result.id} chosen={room.chosenTakeId === result.id} name={name} />
              <Button variant="outline" size="lg" className="w-full" asChild>
                <a href={apiUrl(result.photoUrl)} download>
                  <DownloadIcon data-icon="inline-start" />
                  {t("redesign.download")}
                </a>
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
      <aside className="rounded-2xl border bg-card p-5 shadow-soft">
        <fieldset disabled={redesign.isPending} className="min-w-0">
          <RedesignOptions value={choices} onChange={setChoices} />
        </fieldset>
        {result && (
          <div className="mt-6 space-y-2.5">
            <p className="text-sm font-semibold">{t("redesign.startFrom")}</p>
            <div role="radiogroup" aria-label={t("redesign.startFrom")} className="grid grid-cols-2 gap-1 rounded-xl border bg-muted/40 p-1">
              {[false, true].map((option) => (
                <button key={String(option)} type="button" role="radio" aria-checked={fromShown === option} disabled={redesign.isPending}
                  onClick={() => setFromShown(option)} data-redesign-from={option ? "version" : "original"}
                  className="relative rounded-lg px-2 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  {fromShown === option && (
                    <motion.span layoutId="redesign-from" className="absolute inset-0 rounded-lg bg-card shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 34 }} aria-hidden />
                  )}
                  <span className={cn("relative", fromShown === option ? "font-medium" : "text-muted-foreground")}>
                    {t(option ? "redesign.fromShown" : "redesign.fromOriginal")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="sticky bottom-0 -mx-5 mt-6 space-y-2 border-t bg-card px-5 py-4">
          <Button size="lg" className="w-full" disabled={missing !== null || redesign.isPending} onClick={submit} data-redesign-submit>
            <WandSparklesIcon data-icon="inline-start" />
            {t(takes.length > 1 ? "redesign.again" : "redesign.submit")}
          </Button>
          {missing && <p className="text-center text-xs text-muted-foreground">{missing}</p>}
          {!missing && room.aiMode === AI_MODE.Fake && availability?.canChoose && <p className="text-center text-xs text-muted-foreground">{t("redesign.fake")}</p>}
        </div>
        {!redesign.isPending && (
          <Button variant="ghost" className="-mb-1 w-full" asChild>
            <Link to={ROUTES.redesign} search={{}} data-redesign-new>
              <ImagePlusIcon data-icon="inline-start" />
              {t("redesign.newPhoto")}
            </Link>
          </Button>
        )}
      </aside>
    </div>
  )
}
