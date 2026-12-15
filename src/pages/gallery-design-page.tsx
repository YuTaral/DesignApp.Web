import { Link, useParams } from "@tanstack/react-router"
import { ImagesIcon } from "lucide-react"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { EmptyState } from "@/components/empty-state"
import { Page } from "@/components/page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Reveal } from "@/components/reveal"
import { Skeleton } from "@/components/ui/skeleton"
import { dateFormat, roomCount } from "@/features/designs/format"
import { useGalleryDesign } from "@/features/gallery/api"
import { PhotoGrid } from "@/features/gallery/photo-grid"
import { MESSAGES, ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"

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

  return (
    <Page className="sm:py-10">
      <Breadcrumbs>
        <Link to={ROUTES.library} search={{}}>
          Gallery
        </Link>
      </Breadcrumbs>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight break-words sm:text-4xl">{data.name}</h1>
      {data.description && <p className="mt-1.5 max-w-2xl text-sm whitespace-pre-line text-muted-foreground">{data.description}</p>}
      <p className="mt-2 text-xs text-muted-foreground">
        {roomCount(data.rooms.length)} · Shared {dateFormat.format(new Date(data.publishedAt))}
      </p>

      <div className="mt-8 grid gap-x-8 gap-y-10 lg:grid-cols-2">
        {data.rooms.map((room) => (
          <Reveal key={room.id}>
            <section aria-label={room.title} data-gallery-room>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold">{room.title}</h2>
              {room.roomType && <Badge variant="outline">{ROOM_TYPE_NAMES[room.roomType]}</Badge>}
            </div>
            <PhotoGrid photos={room.photos} title={`${data.name}, ${room.title}`} columns="two" />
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
              Back to the gallery
            </Link>
          </Button>
        }
      />
    </Page>
  )
}
