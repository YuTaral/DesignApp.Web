import { Link, useParams } from "@tanstack/react-router"
import { ImagesIcon } from "lucide-react"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { EmptyState } from "@/components/empty-state"
import { Page } from "@/components/page"
import { RoomTypeBadge } from "@/components/room-type-badge"
import { VoteButtons } from "@/features/gallery/vote-buttons"
import { Button } from "@/components/ui/button"
import { Reveal } from "@/components/reveal"
import { Skeleton } from "@/components/ui/skeleton"
import { dateFormat, roomCount } from "@/features/designs/format"
import { useGalleryDesign } from "@/features/gallery/api"
import { PhotoGrid } from "@/features/gallery/photo-grid"
import { GALLERY_KIND, MESSAGES, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** Route `/library/designs/$designId`: a public design with the photos of each of its rooms, for anyone to view. */
export function GalleryDesignPage() {
  const { designId } = useParams({ from: ROUTES.libraryDesign })
  const design = useGalleryDesign(designId)

  if (design.isPending) {
    return (
      <Page>
        <Skeleton className="h-9 w-64 rounded-lg" />
        <Skeleton className="mt-8 aspect-[16/6] rounded-2xl" />
      </Page>
    )
  }

  if (design.isError) {
    return <NotShared />
  }

  const data = design.data
  // What "all photos" saves: every room's, each in a folder of its room's name.
  const everyPhoto = data.rooms.flatMap((room) => room.photos.map((photo) => ({ ...photo, group: room.title, roomType: room.roomType })))

  return (
    <Page className="sm:py-10">
      <Breadcrumbs>
        <Link to={ROUTES.library} search={{}}>
          {t("gallery.gallery")}
        </Link>
      </Breadcrumbs>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight break-words sm:text-4xl">{data.name}</h1>
      {data.description && <p className="mt-1.5 max-w-2xl text-sm whitespace-pre-line text-muted-foreground">{data.description}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-xs text-muted-foreground">
          {roomCount(data.rooms.length)} · {t("gallery.shared", { date: dateFormat.format(new Date(data.publishedAt)) })}
        </p>
        <VoteButtons kind={GALLERY_KIND.Design} id={data.id} votes={data.votes} />
      </div>

      <div className="mt-8 grid gap-x-8 gap-y-10 lg:grid-cols-2">
        {data.rooms.map((room) => (
          <Reveal key={room.id}>
            <section aria-label={room.title} data-gallery-room>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{room.title}</h2>
              {room.roomType && <RoomTypeBadge type={room.roomType} />}
            </div>
            <PhotoGrid photos={room.photos} title={`${data.name}, ${room.title}`} columns="two" everyPhoto={everyPhoto} archiveName={data.name} size={room.size} />
            </section>
          </Reveal>
        ))}
      </div>
    </Page>
  )
}

/** What a missing, private or removed entry shows, with the way back to the gallery. */
export function NotShared() {
  return (
    <Page>
      <EmptyState
        look="page"
        icon={ImagesIcon}
        title={MESSAGES.galleryGone}
        text={MESSAGES.galleryGoneHint}
        action={
          <Button size="lg" asChild>
            <Link to={ROUTES.library} search={{}}>
              {t("gallery.backToTheGallery")}
            </Link>
          </Button>
        }
      />
    </Page>
  )
}
