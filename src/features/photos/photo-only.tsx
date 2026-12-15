import { BuildFromPhotoButton } from "@/features/builder/photo/build-from-photo"
import type { Room } from "@/features/rooms/types"
import { apiUrl } from "@/lib/api"

/**
 * What a room with only its own photo (an upload, a sample room) shows: the photo, and the way to build it in 3D.
 * @param props.room - The room.
 */
export function PhotoOnly({ room }: { room: Room }) {
  return (
  <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-4 py-10 text-center sm:px-6" data-photo-only>
    <img src={apiUrl(room.photoUrl)} alt="" className="max-h-[60dvh] w-full rounded-2xl border bg-muted object-contain shadow-soft" />
    <div className="space-y-1.5">
      <h1 className="text-3xl font-semibold tracking-tight">Build this room in 3D</h1>
      <p className="text-pretty text-muted-foreground">
        The AI reads the photo into a 3D plan you can rearrange, refurnish and restyle, then photograph again.
      </p>
    </div>
    <BuildFromPhotoButton roomId={room.id} size="lg" />
  </div>
  )
}
