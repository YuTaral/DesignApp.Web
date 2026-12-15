import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import type { PhotoTake } from "@/features/rooms/types"
import { apiUrl } from "@/lib/api"
import { PhotoActions } from "./photo-actions"
import { PhotoStrip } from "./photo-strip"
import { t } from "@/lib/i18n"

/**
 * Style of the round arrows on either side of the big photo. They are centred with auto margins, not a translate: a
 * button's press effect sets its own translate, which would drop the arrow by half its height under the pointer and
 * lose the click when it was pressed in its upper half.
 */
const arrowClass = "absolute inset-y-0 my-auto rounded-full bg-background/85 shadow-soft backdrop-blur-sm hover:bg-background"

/** How long (ms) a photo takes to slide in, and how far (px) it slides. */
const SLIDE = { ms: 380, distance: 28, waitForPicture: 350 }

/**
 * A photo as the Copy link and Download buttons take it.
 * @param take - The photo.
 */
function asShown(take: PhotoTake) {
  return { url: take.photoUrl, note: take.note }
}

/**
 * A position in a list that goes round: one before the first is the last, one after the last the first.
 * @param index - The position, at most one outside the list.
 * @param count - The list's length.
 */
function around(index: number, count: number) {
  return (index + count) % count
}

/**
 * A room's photos: the shown one's number and note, then the photo large, with arrows on its left and right (and the
 * arrow keys) to switch, then all of them as small pictures. Used on the photo page and in a design's room photos.
 * @param props.takes - The photos; at least one.
 * @param props.shown - The position of the one shown.
 * @param props.onShow - Shows another photo, by its position.
 * @param props.keys - Where the arrow keys switch photos: anywhere on the page (one viewer on it), or, when the page
 * has several viewers, only while the focus or the pointer is on this one.
 * @param props.imageClassName - Extra classes for the big photo (its height limit).
 * @param props.children - More about the shown photo, after its note (badges).
 * @param props.archiveName - What the photos are of: the name of the zip file when all of them are downloaded.
 * @param props.overlay - Shown over the big photo (a loader while it is being changed), if anything.
 */
export function PhotoViewer({
  takes,
  shown,
  onShow,
  keys = "page",
  imageClassName,
  children,
  overlay,
  archiveName,
}: {
  takes: PhotoTake[]
  shown: number
  onShow: (index: number) => void
  keys?: "page" | "focus"
  imageClassName?: string
  children?: ReactNode
  overlay?: ReactNode
  archiveName?: string
}) {
  const rootRef = useRef<HTMLElement>(null)
  const pictureRef = useRef<HTMLImageElement>(null)
  const lastShown = useRef(shown)

  // The arrow keys switch photos: not while typing, nor while a dialog asks something (unless this is in that dialog),
  // nor, for one of several viewers, while the focus and the pointer are elsewhere.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const root = rootRef.current
      const typing = (event.target as HTMLElement | null)?.closest("input, textarea, [contenteditable=true]")
      const dialog = document.querySelector("[role=dialog], [role=alertdialog]")
      const asking = dialog !== null && !dialog.contains(root)
      const others = document.querySelectorAll("[data-photo-viewer]").length > 1
      const elsewhere = keys === "focus" && others && !root?.contains(document.activeElement) && !root?.matches(":hover")

      if (typing || asking || elsewhere || takes.length < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) {
        return
      }

      event.preventDefault()
      onShow(around(shown + (event.key === "ArrowLeft" ? -1 : 1), takes.length))
    }

    window.addEventListener("keydown", onKey)

    return () => window.removeEventListener("keydown", onKey)
  }, [takes.length, shown, onShow, keys])

  // The photos on either side load in the background, so switching to one shows it at once.
  useEffect(() => {
    for (const step of [-1, 1]) {
      const next = takes[around(shown + step, takes.length)]

      if (next && takes.length > 1) {
        new Image().src = apiUrl(next.photoUrl)
      }
    }
  }, [shown, takes])

  // A new photo slides in from the side it was switched towards, once it has loaded (held hidden until then).
  useLayoutEffect(() => {
    const picture = pictureRef.current
    const before = lastShown.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    lastShown.current = shown

    if (!picture || before === shown || still) {
      return
    }

    const forward = around(shown - before, takes.length) <= takes.length / 2
    const from = forward ? SLIDE.distance : -SLIDE.distance
    const motion = picture.animate(
      [
        { opacity: 0, transform: `translateX(${from}px) scale(0.985)`, filter: "blur(5px)" },
        { opacity: 1, transform: "none", filter: "none" },
      ],
      { duration: SLIDE.ms, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
    )
    // Plays once: a second play() on a finished animation would start it over (the load, then the wait running out).
    const play = () => {
      window.clearTimeout(give)
      picture.removeEventListener("load", play)

      if (motion.playState === "paused") {
        motion.play()
      }
    }
    const give = window.setTimeout(play, SLIDE.waitForPicture)

    motion.pause()

    if (picture.complete) {
      play()
    } else {
      picture.addEventListener("load", play, { once: true })
    }

    return () => {
      window.clearTimeout(give)
      picture.removeEventListener("load", play)
      motion.cancel()
    }
  }, [shown, takes.length])

  const take = takes[shown]
  const several = takes.length > 1

  return (
    <figure ref={rootRef} className="flex min-h-0 min-w-0 flex-col gap-2" data-photo-viewer>
      <figcaption className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span className="tabular-nums">
          {t("photos.xOfY", { n: shown + 1, total: takes.length })}
        </span>
        <span className="min-w-0 truncate">{take.note}</span>
        {children}
        <PhotoActions photo={asShown(take)} all={takes.map(asShown)} archiveName={archiveName} className="ml-auto" />
      </figcaption>
      <div className="relative overflow-hidden rounded-2xl border bg-muted">
        <img
          ref={pictureRef}
          src={apiUrl(take.photoUrl)}
          alt={take.note || t("photos.theRoom")}
          className={cn("mx-auto w-full object-contain", imageClassName)}
          style={{ aspectRatio: `${take.width} / ${take.height}` }}
          data-photo-shown={take.id}
        />
        {overlay}
        {several && (
          <>
            <Button variant="outline" size="icon" className={cn(arrowClass, "left-3")} aria-label={t("photos.previousPhoto")} onClick={() => onShow(around(shown - 1, takes.length))} data-previous-photo>
              <ChevronLeftIcon />
            </Button>
            <Button variant="outline" size="icon" className={cn(arrowClass, "right-3")} aria-label={t("photos.nextPhoto")} onClick={() => onShow(around(shown + 1, takes.length))} data-next-photo>
              <ChevronRightIcon />
            </Button>
          </>
        )}
      </div>
      <PhotoStrip takes={takes} shown={shown} onShow={onShow} />
    </figure>
  )
}
