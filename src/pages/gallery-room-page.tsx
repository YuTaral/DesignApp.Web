import { Link, useParams } from "@tanstack/react-router"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { Page } from "@/components/page"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useGalleryRoom } from "@/features/gallery/api"
import { PhotoGrid } from "@/features/gallery/photo-grid"
import { ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"
import { NotShared } from "./gallery-design-page"

/** Route `/library/rooms/$roomId`: one room's public photos, for anyone to view. */
export function GalleryRoomPage() {
  const { roomId } = useParams({ from: ROUTES.libraryRoom })
  const room = useGalleryRoom(roomId)

  if (room.isPending) {
    return (
      <Page>
        <Skeleton className="h-9 w-64 rounded-lg" />
        <Skeleton className="mt-8 aspect-[16/6] rounded-2xl" />
      </Page>
    )
  }

  if (room.isError) {
    return <NotShared />
  }

  const data = room.data

  return (
    <Page className="sm:py-10">
      <Breadcrumbs>
        <Link to={ROUTES.library} search={{}}>
          Gallery
        </Link>
      </Breadcrumbs>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{data.title}</h1>
        {data.roomType && <Badge variant="outline">{ROOM_TYPE_NAMES[data.roomType]}</Badge>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {data.photos.length} {data.photos.length === 1 ? "photo" : "photos"}
      </p>
      <div className="mt-8">
        <PhotoGrid photos={data.photos} title={data.title} />
      </div>
    </Page>
  )
}
