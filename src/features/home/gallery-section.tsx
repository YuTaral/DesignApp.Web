import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { AnimatePresence, motion, MotionConfig } from "motion/react"
import { ArrowRightIcon, ImagesIcon } from "lucide-react"

import { PillTabs } from "@/components/pill-tabs"
import { TweenNumber } from "@/components/tween-number"
import { Button } from "@/components/ui/button"
import { useGallery, type GalleryEntry, type GalleryFilters } from "@/features/gallery/api"
import { HOME } from "@/features/home/home-constants"
import { apiUrl } from "@/lib/api"
import { GALLERY_KIND, ROOM_TYPE, ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"

/** The chips over the mosaic: what each shows from the gallery. */
const CHIPS: { id: string; name: MessageKey; filters: GalleryFilters }[] = [
  { id: "all", name: "home.chipLatest", filters: {} },
  { id: "designs", name: "home.chipDesigns", filters: { kind: GALLERY_KIND.Design } },
  { id: ROOM_TYPE.LivingRoom, name: "home.chipLiving", filters: { roomType: ROOM_TYPE.LivingRoom } },
  { id: ROOM_TYPE.Kitchen, name: "home.chipKitchens", filters: { roomType: ROOM_TYPE.Kitchen } },
  { id: ROOM_TYPE.Bedroom, name: "home.chipBedrooms", filters: { roomType: ROOM_TYPE.Bedroom } },
  { id: ROOM_TYPE.Bathroom, name: "home.chipBathrooms", filters: { roomType: ROOM_TYPE.Bathroom } },
]

/**
 * What people shared, as a mosaic: the newest (or a kind of room's) entry big, four more around it, each a cover with
 * its name that lifts and zooms on hover. Chips change what the mosaic shows, the tiles swapping with a fade; a count
 * and a button lead on to the whole gallery. Nothing shows while the gallery loads or when nothing is shared yet.
 */
export function GallerySection() {
  const [chip, setChip] = useState(CHIPS[0].id)
  const current = CHIPS.find((c) => c.id === chip) ?? CHIPS[0]
  const everything = useGallery({})
  const shown = useGallery(current.filters)
  const total = everything.data?.total ?? 0
  const tiles = (shown.data?.items ?? []).filter((entry) => entry.coverUrl).slice(0, HOME.galleryTiles)

  if (total === 0) {
    return null
  }

  return (
    <MotionConfig reducedMotion="user">
      <section aria-labelledby="gallery-heading" className="space-y-5" data-home-gallery>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-teal">{t("home.gallery")}</p>
            <h2 id="gallery-heading" className="mt-1 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              {t("home.roomsPeopleMadeAnd")}
            </h2>
            <p className="mt-2 text-pretty text-muted-foreground">
              <TweenNumber value={total} /> {t("home.designsAndRoomsToBrowse")}
            </p>
          </div>
          <Button variant="outline" asChild className="group">
            <Link to={ROUTES.library} search={{}}>
              <ImagesIcon data-icon="inline-start" />
              {t("home.browseTheGallery")}
              <ArrowRightIcon data-icon="inline-end" className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </Link>
          </Button>
        </div>

        <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="w-fit [&>div]:flex-nowrap">
            <PillTabs label={t("home.showInTheMosaic")} tabs={CHIPS.map(({ id, name }) => ({ id, name: t(name) }))} value={chip} onPick={setChip} />
          </div>
        </div>

        {/* Keyed by the chip, so a change fades the old tiles out and the new ones in. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.ul
            key={chip}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            aria-label={t(current.name)}
          >
            {tiles.length === 0 && <li className="col-span-full grid aspect-[16/6] place-items-center rounded-2xl border border-dashed text-sm text-muted-foreground">{t("home.nothingHereYet")}</li>}
            {tiles.map((entry, i) => (
              <Tile key={`${entry.kind}-${entry.id}`} entry={entry} big={i === 0} index={i} />
            ))}
          </motion.ul>
        </AnimatePresence>
      </section>
    </MotionConfig>
  )
}

/**
 * One tile of the mosaic: the cover filling it, a dark fade at the bottom with the kind, name and count.
 * @param props.entry - The design or room.
 * @param props.big - The first tile, twice as wide and tall on a wide screen.
 * @param props.index - Its place, for how long it waits to arrive.
 */
function Tile({ entry, big, index }: { entry: GalleryEntry; big: boolean; index: number }) {
  const isDesign = entry.kind === GALLERY_KIND.Design
  const link = isDesign
    ? ({ to: ROUTES.libraryDesign, params: { designId: entry.id } } as const)
    : ({ to: ROUTES.libraryRoom, params: { roomId: entry.id } } as const)
  const detail = isDesign ? t("home.roomCount", { count: entry.count }) : (entry.roomType ? ROOM_TYPE_NAMES[entry.roomType] : t("home.roomPhotos"))

  return (
    <motion.li
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: "easeOut", delay: index * 0.07 } }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={"group relative overflow-hidden rounded-2xl border bg-muted shadow-soft transition-shadow duration-300 hover:shadow-float " + (big ? "col-span-2 aspect-[4/3] sm:row-span-2 sm:aspect-auto" : "aspect-square")}
    >
      <img
        src={apiUrl(entry.coverUrl ?? "")}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.07] motion-reduce:transition-none"
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 via-black/25 to-transparent transition-opacity duration-300 group-hover:from-black/80" />
      <span className={"absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-medium tracking-wide uppercase shadow-soft " + (isDesign ? "bg-teal-soft text-teal-soft-foreground" : "bg-background text-primary")}>
        {isDesign ? t("home.kindDesign") : t("home.kindRoom")}
      </span>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
        <div className="min-w-0">
          <p className={"truncate font-medium " + (big ? "text-lg sm:text-xl" : "text-sm")}>{entry.title}</p>
          <p className="truncate text-xs text-white/75">{detail}</p>
        </div>
        <ArrowRightIcon className="size-4 shrink-0 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 motion-reduce:transition-none" aria-hidden />
      </div>
      {/* Over the whole tile, the picture included: a link stretched from the name would stop at the name's own box. */}
      <Link {...link} aria-label={entry.title} className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset" />
    </motion.li>
  )
}
