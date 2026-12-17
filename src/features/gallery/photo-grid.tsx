import { useState } from "react"
import { motion, MotionConfig } from "motion/react"
import { ExpandIcon } from "lucide-react"

import { apiUrl } from "@/lib/api"
import { GALLERY, type RoomType } from "@/lib/constants"
import type { GalleryPhoto, RoomSize } from "./api"
import { PhotoDetails } from "./photo-details"
import { PhotoLightbox, type LightboxPhoto } from "./photo-lightbox"
import { t } from "@/lib/i18n"

/**
 * A room's photos as small pictures; one opens large, with arrows (and the arrow keys) to the others.
 * @param props.photos - The photos; at least one.
 * @param props.title - What they are of, for the large view's heading.
 * @param props.everyPhoto - What the large view moves through and Download's "all photos" saves, when that is more than this room's (a design's photos of every room); this room's photos by default.
 * @param props.archiveName - The zip file's name; the title by default.
 * @param props.columns - "three" (default) fills a wide page up to three across; "two" is for a half-width column.
 * @param props.size - The room's size, shown under each photo with its style and colors.
 * @param props.roomType - The room's type, which Restyle starts the Redesign page with.
 */
export function PhotoGrid({ photos, title, columns = "three", everyPhoto, archiveName, size = null, roomType = null }: { photos: GalleryPhoto[]; title: string; columns?: "two" | "three"; everyPhoto?: LightboxPhoto[]; archiveName?: string; size?: RoomSize | null; roomType?: RoomType | null }) {
  const [open, setOpen] = useState<number | null>(null)
  // What the large view moves through: this room's photos, or a design's photos of every room.
  const sequence: LightboxPhoto[] = everyPhoto ?? photos.map((photo) => ({ ...photo, roomType }))
  // Which way the large photo last moved, so the next one slides in from that side.
  const [direction, setDirection] = useState(1)
  const move = (by: number) => {
    setDirection(by)
    setOpen((current) => (current === null ? null : (current + by + sequence.length) % sequence.length))
  }
  const jump = (position: number) => {
    setDirection(position >= (open ?? 0) ? 1 : -1)
    setOpen(position)
  }
  const openPhoto = (photo: GalleryPhoto) => {
    setOpen(Math.max(0, sequence.findIndex((other) => other.url === photo.url)))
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
              onClick={() => openPhoto(photo)}
              data-gallery-photo
            >
              <img src={apiUrl(photo.url)} alt="" width={photo.width} height={photo.height} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06] motion-reduce:transition-none" />
              <span aria-hidden className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100 group-focus-visible:bg-black/25 group-focus-visible:opacity-100">
                <span className="grid size-11 scale-75 place-items-center rounded-full bg-background/90 shadow-soft transition-transform duration-300 group-hover:scale-100 group-focus-visible:scale-100">
                  <ExpandIcon className="size-5" />
                </span>
              </span>
            </button>
            <PhotoDetails photo={photo} size={size} />
            {photo.note && <p className="mt-1.5 line-clamp-2 px-1 text-sm text-muted-foreground" data-gallery-photo-note>{photo.note}</p>}
          </motion.li>
        ))}
      </ul>
      <PhotoLightbox
        photos={sequence}
        index={open}
        direction={direction}
        title={title}
        archiveName={archiveName ?? title}
        onMove={move}
        onJump={jump}
        onClose={() => setOpen(null)}
      />
    </MotionConfig>
  )
}
