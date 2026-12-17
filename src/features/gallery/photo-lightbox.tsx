import { AnimatePresence, motion } from "motion/react"
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { PhotoActions } from "@/features/photos/photo-actions"
import { RestyleButton } from "./restyle-button"
import { apiUrl } from "@/lib/api"
import type { RoomType } from "@/lib/constants"
import type { GalleryPhoto } from "./api"
import { t } from "@/lib/i18n"

/** A photo in the large view: the room it is of too, when the photos are of several rooms (a design's), and its type. */
export type LightboxPhoto = GalleryPhoto & { group?: string; roomType?: RoomType | null }

/** The round buttons over the photo's sides and top: dark glass, so they read on any picture, light or dark. */
const glass = "rounded-full border-white/15 bg-black/45 text-white shadow-soft backdrop-blur-md hover:bg-black/65 hover:text-white dark:bg-black/45 dark:hover:bg-black/65"

/**
 * The large view of a photo, in a dialog: the photo as big as the window allows on a dark stage, arrows over its sides
 * and a counter over its bottom, the room and note under it with Restyle, Copy link and Download, and, when there are several,
 * all of them as small pictures to jump between. The arrow keys move through them.
 * @param props.photos - The photos it moves through.
 * @param props.index - The one shown, by position; null while the view is closed.
 * @param props.direction - Which way the shown one last moved (1 forward, -1 back), for the side it slides in from.
 * @param props.title - What the photos are of, for the heading and the descriptions.
 * @param props.archiveName - The zip file's name when all of them are downloaded.
 * @param props.onMove - Moves by a number of photos, with wrap-around.
 * @param props.onJump - Shows a photo by its position.
 * @param props.onClose - Closes the view.
 */
export function PhotoLightbox({
  photos,
  index,
  direction,
  title,
  archiveName,
  onMove,
  onJump,
  onClose,
}: {
  photos: LightboxPhoto[]
  index: number | null
  direction: number
  title: string
  archiveName: string
  onMove: (by: number) => void
  onJump: (position: number) => void
  onClose: () => void
}) {
  const shown = index === null ? undefined : photos[index]
  const several = photos.length > 1
  const position = (index ?? 0) + 1

  return (
    <Dialog open={shown !== undefined} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="max-w-6xl gap-3 [--dialog-pad:--spacing(2)] sm:[--dialog-pad:--spacing(3)]"
        closable={false}
        onKeyDown={(event) => {
          // Keys pressed in the dialog opened over this one (Download's choice) bubble through React, but are not for the photos.
          if (several && event.currentTarget.contains(event.target as Node) && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
            onMove(event.key === "ArrowLeft" ? -1 : 1)
          }
        }}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{t("gallery.photoOf", { n: position, total: photos.length })}</DialogDescription>
        <div className="relative grid overflow-hidden rounded-xl bg-neutral-950 ring-1 ring-black/10 dark:ring-white/10">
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
                alt={t("gallery.photoAlt", { title, n: position, total: photos.length })}
                className="max-h-[72dvh] min-h-48 w-full object-contain"
                data-gallery-large
              />
            )}
          </AnimatePresence>
          <DialogClose asChild>
            <Button variant="outline" size="icon-sm" className={cn("absolute top-3 right-3", glass)} data-gallery-close>
              <XIcon />
              <span className="sr-only">{t("builder.close")}</span>
            </Button>
          </DialogClose>
          {several && (
            <>
              <Button variant="outline" size="icon" className={cn("absolute inset-y-0 left-3 my-auto", glass)} aria-label={t("gallery.previousPhoto")} onClick={() => onMove(-1)} data-gallery-previous>
                <ChevronLeftIcon />
              </Button>
              <Button variant="outline" size="icon" className={cn("absolute inset-y-0 right-3 my-auto", glass)} aria-label={t("gallery.nextPhoto")} onClick={() => onMove(1)} data-gallery-next>
                <ChevronRightIcon />
              </Button>
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white tabular-nums backdrop-blur-md">
                {position} / {photos.length}
              </span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
          <div className="min-w-0 flex-1 basis-48">
            <p className="truncate font-heading text-base font-semibold tracking-tight">{shown?.group ?? title}</p>
            <p className="truncate text-sm text-muted-foreground">{shown?.note || (shown?.group ? title : "")}</p>
          </div>
          {shown && (
            <div className="flex flex-wrap items-center gap-2">
              <RestyleButton photo={shown} />
              <PhotoActions photo={shown} all={photos} archiveName={archiveName} />
            </div>
          )}
        </div>
        {several && (
          <ul className="flex min-w-0 justify-center-safe gap-2 overflow-x-auto p-1 [scrollbar-width:none]" aria-label={t("photos.photos")} data-gallery-thumbs>
            {photos.map((photo, i) => (
              <li key={photo.url} className="shrink-0">
                <button
                  type="button"
                  aria-label={t("gallery.photoOf", { n: i + 1, total: photos.length })}
                  aria-current={i === index}
                  onClick={() => onJump(i)}
                  className={cn(
                    "block overflow-hidden rounded-lg outline-none transition-[opacity,box-shadow] focus-visible:ring-3 focus-visible:ring-ring/50",
                    i === index ? "ring-2 ring-primary" : "opacity-60 hover:opacity-100"
                  )}
                >
                  <img src={apiUrl(photo.url)} alt="" loading="lazy" decoding="async" className="h-12 w-auto object-cover sm:h-14" style={{ aspectRatio: `${photo.width} / ${photo.height}` }} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
