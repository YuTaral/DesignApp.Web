import { Link, useParams } from "@tanstack/react-router"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { Page } from "@/components/page"
import { RoomTypeBadge } from "@/components/room-type-badge"
import { VoteButtons } from "@/features/gallery/vote-buttons"
import { Skeleton } from "@/components/ui/skeleton"
import { useGalleryRoom } from "@/features/gallery/api"
import { PhotoGrid } from "@/features/gallery/photo-grid"
import { GALLERY_KIND, ROUTES } from "@/lib/constants"
import { NotShared } from "./gallery-design-page"
import { t } from "@/lib/i18n"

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
          {t("gallery.gallery")}
        </Link>
      </Breadcrumbs>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{data.title}</h1>
        {data.roomType && <RoomTypeBadge type={data.roomType} />}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-xs text-muted-foreground">
          {data.photos.length} {data.photos.length === 1 ? "photo" : "photos"}
        </p>
        {data.votes && <VoteButtons kind={GALLERY_KIND.Room} id={data.id} votes={data.votes} />}
      </div>
      <div className="mt-8">
        <PhotoGrid photos={data.photos} title={data.title} size={data.size} roomType={data.roomType} />
      </div>
    </Page>
  )
}
