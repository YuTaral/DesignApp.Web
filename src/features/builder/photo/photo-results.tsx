import { useState } from "react"
import { CheckIcon, ClockIcon, Rotate3dIcon, TriangleAlertIcon } from "lucide-react"
import { cn } from "cn"

import { DotLoader } from "@/components/dot-loader"
import { t } from "@/lib/i18n"

/** One photo of a run: still to come, being made, made, or failed. */
export type PhotoResult = {
  /** Its own name in the run. */
  key: string
  /** Its view's name. */
  name: string
  state: "waiting" | "making" | "done" | "failed"
  /** The 3D picture of its view, shown while it is made; the 360° view has none. */
  preview?: string
  /** The made photo's address. */
  url?: string
  /** Why it couldn't be made. */
  error?: string
  /** The room's 360° view. */
  around?: boolean
}

/** What each state says. */
const STATE_NAMES = { waiting: "builder.stateWaiting", making: "builder.generating", done: "builder.stateDone", failed: "builder.stateFailed" } as const

/**
 * The photos of a run as they are made: a large stage with one of them, and under it a tile for each. A photo appears
 * the moment it is ready, swept in over its 3D view; the others show their view with a light moving across it. The stage
 * shows the first one ready, until another tile is picked.
 * @param props.photos - The run's photos.
 */
export function PhotoResults({ photos }: { photos: PhotoResult[] }) {
  // The tile the user picked; until then the stage follows the first photo ready, and keeps it.
  const [picked, setPicked] = useState<string>()
  const [first, setFirst] = useState<string>()
  const ready = photos.find((p) => p.state === "done")

  if (!first && ready) {
    setFirst(ready.key)
  }

  const key = picked ?? first ?? ready?.key
  const shown = photos.find((p) => p.key === key) ?? photos.find((p) => p.state === "making") ?? photos[0]

  if (!shown) {
    return null
  }

  return (
    <div className="space-y-3" data-results>
      {/* No taller than leaves the tiles and buttons in reach. */}
      <figure className="mx-auto w-full max-w-[calc(52dvh*4/3)]" data-stage={shown.state}>
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border bg-muted shadow-float">
          <Picture key={shown.key} photo={shown} />
          {shown.state !== "done" && (
            <div className="absolute inset-0 grid place-items-center p-4" role="status">
              {shown.state === "failed" ? (
                <div className="max-w-sm space-y-2 rounded-2xl border bg-card/95 p-4 text-center shadow-float">
                  <TriangleAlertIcon className="mx-auto size-5 text-destructive" aria-hidden />
                  <p className="text-sm text-destructive">{shown.error}</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3 rounded-2xl border bg-card/85 px-6 py-4 shadow-float backdrop-blur-md">
                  {shown.state === "making" ? <DotLoader label={t("builder.generating")} /> : <ClockIcon className="size-5 text-primary" aria-hidden />}
                  <p className="text-sm font-medium">{t(STATE_NAMES[shown.state])}</p>
                </div>
              )}
            </div>
          )}
          <figcaption className="absolute bottom-3 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">
            {shown.around && <Rotate3dIcon className="size-3.5 shrink-0" aria-hidden />}
            <span className="truncate">{shown.name}</span>
          </figcaption>
        </div>
      </figure>

      {photos.length > 1 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2">
          {photos.map((photo) => (
            <li key={photo.key} data-result={photo.state} data-panorama-state={photo.around ? photo.state : undefined}>
              <button
                type="button"
                aria-pressed={photo.key === shown.key}
                aria-label={`${photo.name}: ${t(STATE_NAMES[photo.state])}`}
                onClick={() => setPicked(photo.key)}
                className={cn(
                  "relative block aspect-[4/3] w-full overflow-hidden rounded-xl border bg-muted outline-none transition-all focus-visible:ring-3 focus-visible:ring-ring/50",
                  photo.key === shown.key ? "border-primary ring-2 ring-primary" : "opacity-80 hover:opacity-100"
                )}
              >
                <Picture photo={photo} small />
                <span
                  className={cn("absolute right-1 bottom-1 grid size-5 place-items-center rounded-full shadow-soft",
                    photo.state === "done" ? "bg-primary text-primary-foreground" : photo.state === "failed" ? "bg-destructive text-white" : "bg-card/90 text-primary")}
                  aria-hidden
                >
                  {photo.state === "done" ? <CheckIcon className="size-3" />
                    : photo.state === "failed" ? <TriangleAlertIcon className="size-3" />
                      : photo.state === "waiting" ? <ClockIcon className="size-3" />
                        : <span className="size-2 rounded-full bg-primary motion-safe:animate-pulse" />}
                </span>
                {photo.around && <Rotate3dIcon className="absolute top-1 left-1 size-4 text-primary" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * A run photo's picture: its 3D view, softened and with a light sweeping over it while it is made, then the photo swept
 * in over it once it has loaded.
 * @param props.photo - The photo.
 * @param props.small - In a tile, where the view isn't blurred.
 */
function Picture({ photo, small }: { photo: PhotoResult; small?: boolean }) {
  const [loaded, setLoaded] = useState(false)
  const making = photo.state === "making"

  return (
    <>
      {photo.preview && (
        <img
          src={photo.preview}
          alt=""
          className={cn("absolute inset-0 size-full object-cover transition-[filter,opacity] duration-500",
            photo.state !== "done" && "opacity-70 saturate-50", photo.state !== "done" && !small && "scale-105 blur-[6px]")}
        />
      )}
      {making && <span className="photo-sweep" aria-hidden />}
      {photo.url && (
        <img
          src={photo.url}
          alt={small ? "" : `${photo.name}, the photo`}
          onLoad={() => setLoaded(true)}
          className={cn("absolute inset-0 size-full object-cover", loaded ? "photo-reveal" : "opacity-0")}
          data-result-photo
        />
      )}
    </>
  )
}
