import { useEffect, useRef, useState } from "react"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { AnimatePresence, motion, MotionConfig } from "motion/react"
import { ArrowUpRightIcon, ImagesIcon, SearchIcon, TriangleAlertIcon, UserRoundIcon, XIcon } from "lucide-react"

import { EmptyState } from "@/components/empty-state"
import { Page, PageTitle } from "@/components/page"
import { Pager } from "@/components/pager"
import { PillTabs } from "@/components/pill-tabs"
import { RoomTypeBadge } from "@/components/room-type-badge"
import { VoteButtons } from "@/features/gallery/vote-buttons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { TweenNumber } from "@/components/tween-number"
import { useOwnIds } from "@/features/gallery/use-own-ids"
import { useGallery, type GalleryEntry, type GalleryFilters } from "@/features/gallery/api"
import { dateFormat } from "@/features/designs/format"
import { apiUrl, errorMessage } from "@/lib/api"
import { GALLERY, GALLERY_KIND, GALLERY_SORT, GALLERY_SORT_NAMES, MESSAGES, ROOM_TYPE, ROOM_TYPE_NAMES, ROUTES, type GallerySort, type RoomType } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** The kind tabs: everything, designs only, rooms only. */
/** The kind tabs, named when asked, so they follow the language. */
const kindTabs = () => [
  { id: "all", name: t("gallery.kindAll") },
  { id: GALLERY_KIND.Design, name: t("gallery.kindDesigns") },
  { id: GALLERY_KIND.Room, name: t("gallery.kindRooms") },
]

/**
 * Route `/library`: the gallery of designs and rooms their makers made public, open to everyone. The search, filters,
 * order and page are in the address, so a link or Back keeps them; a page holds `GALLERY.pageSize` entries.
 */
export function GalleryPage() {
  const search = useSearch({ from: ROUTES.library })
  const navigate = useNavigate({ from: ROUTES.library })
  const filters: GalleryFilters = { q: search.q, kind: search.kind, roomType: search.roomType, sort: search.sort, page: search.page }
  const gallery = useGallery(filters)
  const own = useOwnIds()
  const grid = useRef<HTMLDivElement>(null)
  const firstPage = useRef(search.page)
  const data = gallery.data
  const filtered = Boolean(search.q || search.kind || search.roomType)
  // A change of filter starts again at the first page; only the page link keeps it.
  const change = (next: Partial<GalleryFilters>) => {
    void navigate({ search: (previous: GalleryFilters) => ({ ...previous, page: undefined, ...next }), replace: true })
  }

  // A new page brings the top of the list back into view, so the new cards are seen arriving.
  useEffect(() => {
    if (firstPage.current === search.page) {
      return
    }

    firstPage.current = search.page
    grid.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [search.page])

  return (
    <MotionConfig reducedMotion="user">
    <Page>
      <PageTitle title={t("gallery.gallery")} description={t("gallery.designsAndRoomPhotos")} />

      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center" data-gallery-filters>
        <SearchBox value={search.q ?? ""} onSearch={(q) => change({ q: q || undefined })} />
        <div className="w-fit shrink-0 [&>div]:flex-nowrap">
          <PillTabs label={t("gallery.show")} tabs={kindTabs()} value={search.kind ?? "all"} onPick={(id) => change({ kind: id === "all" ? undefined : (id as GalleryFilters["kind"]) })} />
        </div>
        <div className="flex gap-3 lg:ml-auto">
          <NativeSelect
            aria-label={t("gallery.roomType")}
            className="sm:w-44"
            value={search.roomType ?? ""}
            onChange={(event) => change({ roomType: (event.target.value || undefined) as RoomType | undefined })}
            data-gallery-type
          >
            <option value="">{t("gallery.anyRoomType")}</option>
            {Object.values(ROOM_TYPE).map((type) => (
              <option key={type} value={type}>
                {ROOM_TYPE_NAMES[type]}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label={t("gallery.sortBy")}
            className="sm:w-44"
            value={search.sort ?? GALLERY_SORT.Newest}
            onChange={(event) => change({ sort: event.target.value === GALLERY_SORT.Newest ? undefined : (event.target.value as GallerySort) })}
            data-gallery-sort
          >
            {Object.values(GALLERY_SORT).map((sort) => (
              <option key={sort} value={sort}>
                {GALLERY_SORT_NAMES[sort]}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      <div ref={grid} className="scroll-mt-20" />
      {data && (
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite" data-gallery-count>
          {data.total === 0 ? t("gallery.noResults") : <><TweenNumber value={data.total} /> {t("gallery.resultsWord", { count: data.total })}</>}
        </p>
      )}

      {gallery.isPending ? (
        <CardGrid>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-2xl" />
          ))}
        </CardGrid>
      ) : gallery.isError ? (
        <EmptyState
          tone="error"
          icon={TriangleAlertIcon}
          title={MESSAGES.galleryLoadFailed}
          text={errorMessage(gallery.error)}
          action={
            <Button size="lg" onClick={() => gallery.refetch()}>
              {t("gallery.tryAgain")}
            </Button>
          }
        />
      ) : gallery.data.items.length === 0 && gallery.data.total > 0 ? (
        <EmptyState
          icon={ImagesIcon}
          title={t("gallery.noSuchPage", { page: gallery.data.page })}
          text={t("gallery.pagesForSearch", { count: gallery.data.totalPages })}
          action={
            <Button size="lg" asChild>
              <Link to={ROUTES.library} search={(previous: GalleryFilters) => ({ ...previous, page: undefined })}>
                {t("gallery.goToTheFirst")}
              </Link>
            </Button>
          }
        />
      ) : gallery.data.items.length === 0 ? (
        <EmptyState
          icon={ImagesIcon}
          title={filtered ? MESSAGES.galleryNoMatch : MESSAGES.galleryEmpty}
          text={filtered ? MESSAGES.galleryNoMatchHint : MESSAGES.galleryEmptyHint}
          action={
            filtered ? (
              <Button size="lg" variant="outline" onClick={() => change({ q: undefined, kind: undefined, roomType: undefined })}>
                {t("gallery.clearFilters")}
              </Button>
            ) : (
              <Button size="lg" asChild>
                <Link to={ROUTES.designs}>{t("gallery.myDesigns")}</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <CardGrid dimmed={gallery.isPlaceholderData}>
            <AnimatePresence mode="popLayout">
              {gallery.data.items.map((entry, i) => (
                <EntryCard key={`${entry.kind}-${entry.id}`} entry={entry} index={i} own={own.has(entry.id)} />
              ))}
            </AnimatePresence>
          </CardGrid>
          {gallery.data.totalPages > 1 && (
            <Pager
              page={gallery.data.page}
              pages={gallery.data.totalPages}
              label={t("gallery.pagesOfTheGallery")}
              link={(to, content) => (
                <Link to={ROUTES.library} search={(previous: GalleryFilters) => ({ ...previous, page: to > 1 ? to : undefined })}>
                  {content}
                </Link>
              )}
              data-gallery-pager
            />
          )}
        </>
      )}
    </Page>
    </MotionConfig>
  )
}

/**
 * The search field: it searches a moment after typing stops, or at once on Enter, and has a button to clear it.
 * @param props.value - The search in the address.
 * @param props.onSearch - Searches for a text.
 */
function SearchBox({ value, onSearch }: { value: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)

  // The address changed from outside (Back, a link, Clear filters): show its search, unless it is what was just typed.
  if (value !== seen) {
    setSeen(value)

    if (value !== text.trim()) {
      setText(value)
    }
  }

  useEffect(() => {
    if (text.trim() === value) {
      return
    }

    const timer = setTimeout(() => onSearch(text.trim()), GALLERY.searchDelayMs)

    return () => clearTimeout(timer)
  }, [text, value, onSearch])

  return (
    <form
      role="search"
      className="relative w-full lg:max-w-sm"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(text.trim())
      }}
    >
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        aria-label={t("gallery.searchTheGallery")}
        placeholder={t("gallery.searchByName")}
        maxLength={GALLERY.maxSearch}
        className="pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
        value={text}
        onChange={(event) => setText(event.target.value)}
        data-gallery-search
      />
      <AnimatePresence>
        {text && (
          <motion.span className="absolute top-1/2 right-1 -translate-y-1/2" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ duration: 0.15 }}>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t("gallery.clearTheSearch")} onClick={() => setText("")}>
              <XIcon />
            </Button>
          </motion.span>
        )}
      </AnimatePresence>
    </form>
  )
}

/**
 * The cards' responsive grid.
 * @param props.children - The cards.
 * @param props.dimmed - Fades it while the next page loads.
 */
function CardGrid({ children, dimmed = false }: { children: React.ReactNode; dimmed?: boolean }) {
  return (
    <ul className={"mt-4 grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 " + (dimmed ? "opacity-60" : "")} data-gallery-grid>
      {children}
    </ul>
  )
}

/** The longest (seconds) a card waits to arrive, so a full page still lands within a moment. */
const MAX_STAGGER = 0.5

/**
 * One design or room: its cover, kind, title, what it holds and when it was shared; the whole card opens it. Cards rise
 * in one after another, lift on hover, and glide to their new places when the filters change.
 * @param props.entry - The entry.
 * @param props.index - Its place on the page, for how long it waits to arrive.
 * @param props.own - Whether the signed-in user shared it, which a badge on the cover says.
 */
function EntryCard({ entry, index, own }: { entry: GalleryEntry; index: number; own: boolean }) {
  const isDesign = entry.kind === GALLERY_KIND.Design
  const label = isDesign ? t("home.roomCount", { count: entry.count }) : t("gallery.photoCount", { count: entry.count })
  const link = isDesign
    ? ({ to: ROUTES.libraryDesign, params: { designId: entry.id } } as const)
    : ({ to: ROUTES.libraryRoom, params: { roomId: entry.id } } as const)

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 28, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: "easeOut", delay: Math.min(index * 0.04, MAX_STAGGER) } }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      whileTap={{ scale: 0.985 }}
      className="group relative overflow-hidden rounded-2xl border bg-card shadow-soft transition-shadow duration-300 hover:shadow-float"
      data-gallery-entry={entry.kind}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {entry.coverUrl && <CoverImage src={apiUrl(entry.coverUrl)} />}
        {own && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-soft" data-gallery-own>
            <UserRoundIcon className="size-3.5" aria-hidden />
            {t("gallery.yours")}
          </span>
        )}
        {/* Slides up when the card is hovered or has the focus. */}
        <span
          aria-hidden
          className="absolute right-3 bottom-3 flex items-center gap-1 rounded-full bg-background/90 px-3 py-1 text-xs font-medium shadow-soft backdrop-blur-sm translate-y-3 opacity-0 transition-all duration-300 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none"
        >
          {t("gallery.view")}
          <ArrowUpRightIcon className="size-3.5" />
        </span>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2">
          <Badge variant={isDesign ? "teal" : "secondary"}>{isDesign ? t("home.kindDesign") : t("home.kindRoom")}</Badge>
          {entry.roomType && <RoomTypeBadge type={entry.roomType} />}
        </div>
        {/* The link covers the card, so the whole card is one target. */}
        <Link {...link} className="mt-2 block truncate font-medium outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:rounded-2xl">
          {entry.title}
        </Link>
        {entry.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{entry.description}</p>}
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="min-w-0 text-xs text-muted-foreground">
            {label} · {t("gallery.shared", { date: dateFormat.format(new Date(entry.publishedAt)) })}
          </p>
          <VoteButtons kind={entry.kind} id={entry.id} votes={entry.votes} />
        </div>
      </div>
    </motion.li>
  )
}

/**
 * A cover that fades in, settling from slightly zoomed in, once it has loaded, and zooms a little on hover.
 * @param props.src - The picture's address.
 */
function CoverImage({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false)

  return (
    <img
      ref={(image) => {
        // Already in the cache: it never fires `load` after the first render.
        if (image?.complete && image.naturalWidth > 0) {
          setLoaded(true)
        }
      }}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={
        "h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.06] motion-reduce:transition-none " +
        (loaded ? "scale-100 opacity-100" : "scale-110 opacity-0")
      }
    />
  )
}
