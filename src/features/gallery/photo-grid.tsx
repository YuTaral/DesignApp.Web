import { useState } from "react"
import { AnimatePresence, motion, MotionConfig } from "motion/react"
import { ChevronLeftIcon, ChevronRightIcon, ExpandIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { apiUrl } from "@/lib/api"
import { GALLERY } from "@/lib/constants"
import { PhotoActions, type ShownPhoto } from "@/features/photos/photo-actions"
import type { GalleryPhoto } from "./api"
import { t } from "@/lib/i18n"

/**
 * A room's photos as small pictures; one opens large, with arrows (and the arrow keys) to the others.
 * @param props.photos - The photos; at least one.
 * @param props.title - What they are of, for the large view's heading.
 * @param props.everyPhoto - What "all photos" in Download saves, when that is more than this room's (a design's photos of every room); this room's photos by default.
 * @param props.archiveName - The zip file's name; the title by default.
 * @param props.columns - "three" (default) fills a wide page up to three across; "two" is for a half-width column.
 */
export function PhotoGrid({ photos, title, columns = "three", everyPhoto, archiveName }: { photos: GalleryPhoto[]; title: string; columns?: "two" | "three"; everyPhoto?: ShownPhoto[]; archiveName?: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const shown = open === null ? null : photos[open]
  // Which way the large photo last moved, so the next one slides in from that side.
  const [direction, setDirection] = useState(1)
  const move = (by: number) => {
    setDirection(by)
    setOpen((current) => (current === null ? null : (current + by + photos.length) % photos.length))
  }

  return (
    <MotionConfig reducedMotion="user">
      <ul
        className={"grid gap-3 " + (photos.length === 1 ? "" : "sm:grid-cols-2 " + (columns === "three" ? "lg:grid-cols-3" : ""))}
        // A lone photo on a wide page keeps its 4:3 but is no taller than what is left of the window, so it needs no scrolling.
        style={photos.length === 1 && columns === "three" ? { maxWidth: `min(100%, calc((100dvh - ${GALLERY.singlePhotoChrome}) * 4 / 3))` } : undefined}
        data-gallery-photos
      >
        {photos.map((photo, i) => (
          <motion.li
            key={photo.url}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "0px 0px -6% 0px" }}
            transition={{ duration: 0.45, ease: "easeOut", delay: Math.min(i, 5) * 0.06 }}
          >
            <button
              type="button"
              className="group relative block w-full overflow-hidden rounded-xl border bg-muted outline-none transition-shadow duration-300 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-label={t("gallery.openPhoto", { n: i + 1, total: photos.length, title })}
              onClick={() => setOpen(i)}
              data-gallery-photo
            >
              <img src={apiUrl(photo.url)} alt="" width={photo.width} height={photo.height} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:transition-none" />
              <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100 group-focus-visible:bg-black/25 group-focus-visible:opacity-100">
                <span className="grid size-11 scale-75 place-items-center rounded-full bg-background/90 shadow-soft transition-transform duration-300 group-hover:scale-100 group-focus-visible:scale-100">
                  <ExpandIcon className="size-5" />
                </span>
              </span>
            </button>
            {photo.note && <p className="mt-1.5 line-clamp-2 px-1 text-sm text-muted-foreground" data-gallery-photo-note>{photo.note}</p>}
          </motion.li>
        ))}
      </ul>
      <Dialog open={shown !== null && shown !== undefined} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent
          className="max-w-4xl [--dialog-pad:--spacing(3)]"
          onKeyDown={(event) => {
            if (photos.length > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
              move(event.key === "ArrowLeft" ? -1 : 1)
            }
          }}
        >
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("gallery.photoOf", { n: (open ?? 0) + 1, total: photos.length })}
          </DialogDescription>
          <div className="grid overflow-hidden rounded-xl bg-muted">
            <AnimatePresence initial={false} mode="popLayout" custom={direction}>
              {shown && (
                <motion.img
                  key={shown.url}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 60, scale: 0.97 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: direction * -60, scale: 0.97 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  src={apiUrl(shown.url)}
                  alt={t("gallery.photoAlt", { title, n: (open ?? 0) + 1, total: photos.length })}
                  className="max-h-[75vh] w-full object-contain"
                  data-gallery-large
                />
              )}
            </AnimatePresence>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1">
            <p className="min-w-0 flex-1 basis-40 truncate text-sm text-muted-foreground">{shown?.note || title}</p>
            {shown && <PhotoActions photo={shown} all={everyPhoto ?? photos} archiveName={archiveName ?? title} />}
            {photos.length > 1 && (
              <div className="flex shrink-0 items-center gap-2">
                <Button variant="outline" size="icon" aria-label={t("gallery.previousPhoto")} onClick={() => move(-1)}>
                  <ChevronLeftIcon />
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {(open ?? 0) + 1} / {photos.length}
                </span>
                <Button variant="outline" size="icon" aria-label={t("gallery.nextPhoto")} onClick={() => move(1)}>
                  <ChevronRightIcon />
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </MotionConfig>
  )
}
