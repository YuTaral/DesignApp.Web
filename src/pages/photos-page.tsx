import { useEffect, useMemo, useRef, useState } from "react"
import { useIsMutating, useQueryClient } from "@tanstack/react-query"
import { Link, useParams, useRouterState } from "@tanstack/react-router"
import { ImageOffIcon, LayersIcon, LogInIcon } from "lucide-react"
import { toast } from "sonner"

import { Breadcrumbs } from "@/components/breadcrumbs"
import { EmptyState } from "@/components/empty-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useAccount } from "@/features/account/api"
import { useSetRoomPublic } from "@/features/gallery/api"
import { ShareToggle } from "@/features/gallery/share-toggle"
import { usePlan } from "@/features/builder/api"
import { BuildFromPhotoButton } from "@/features/builder/photo/build-from-photo"
import { useDesign } from "@/features/designs/api"
import { useFloors } from "@/features/floors/api"
import { ConfirmDialog } from "@/features/designs/components"
import { ChangeOption, ChooseOption, DeleteOption, DescribeOption } from "@/features/photos/photo-options"
import { PanoramaViewer } from "@/features/photos/panorama-viewer"
import { PhotoViewer } from "@/features/photos/photo-viewer"
import { RoomViewSwitch, type RoomView } from "@/features/photos/room-view-switch"
import { LoaderCard } from "@/components/loader-card"
import { chooseRoomTake, saveRoomToPlanDesign, useDeleteTake, useRoom, useRoomTakes } from "@/features/rooms/api"
import { apiUrl, errorMessage } from "@/lib/api"
import { MESSAGES, QUERY_KEYS, ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"

/**
 * Route `/rooms/$roomId/photos`: the photos of a room builder run, one room. The room's photo is shown large, with arrows
 * on either side (and the arrow keys) to switch, and all of them as small pictures below. On the right: "Change with AI" makes a new version
 * of the photo shown from the user's words, and "Use as the room's photo" makes it the one its design and lists show.
 * While a change is being made the photo shows the room loader. "Delete this photo" deletes the one shown (not the
 * room's only photo). The room is in the plan's own design; a guest's goes there once they sign in. A room with only its own photo (an
 * upload, a sample room) shows it, with "Build in 3D".
 */
export function PhotosPage() {
  const { roomId } = useParams({ from: ROUTES.photos })
  const queryClient = useQueryClient()
  const here = useRouterState({ select: (state) => state.location.href })
  const signedIn = useAccount().data?.signedIn === true
  const room = useRoom(roomId)
  const takes = useRoomTakes(roomId)
  const plan = usePlan(room.data?.planId ?? undefined)
  // The floor the room is on, to go back to it with its new photo.
  const floor = useFloors().data?.find((f) => f.rooms.some((r) => r.planId === room.data?.planId))
  const design = useDesign(signedIn ? (plan.data?.designId ?? undefined) : undefined)
  const [shownId, setShownId] = useState<string | null>(null)
  // The photos, or the room's 360° photo to look around and save views of.
  const [view, setView] = useState<RoomView>("photos")
  const [choosing, setChoosing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const deleteTake = useDeleteTake(roomId)
  const setPublic = useSetRoomPublic()
  const changing = useIsMutating({ mutationKey: QUERY_KEYS.roomTakeChange(roomId) }) > 0
  const saving = useRef(false)
  const list = useMemo(() => takes.data ?? [], [takes.data])
  const index = Math.max(0, list.findIndex((t) => t.id === (shownId ?? room.data?.chosenTakeId)))
  const shown = list[index]
  const inDesign = design.data?.rooms.some((r) => r.roomId === roomId) ?? false

  const show = (position: number) => {
    setShownId(list[position]?.id ?? null)
  }

  /** Makes the photo shown the room's photo. */
  const choose = async () => {
    if (!shown) {
      return
    }

    setChoosing(true)

    try {
      const chosen = await chooseRoomTake(roomId, shown.id)

      queryClient.setQueryData(QUERY_KEYS.room(roomId), chosen)
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs })
      toast.success(MESSAGES.roomPhotoChosen)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setChoosing(false)
    }
  }

  // A guest's photos go into the plan's design once they sign in (a signed-in user's went there as they were made, so
  // this only runs again when that design was deleted or was full).
  useEffect(() => {
    if (!signedIn || !room.data?.planId || !plan.data || design.isLoading || inDesign || saving.current) {
      return
    }

    saving.current = true
    saveRoomToPlanDesign(roomId)
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plan(plan.data.id) })
        void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.designs })
        toast.success(MESSAGES.savedToPlanDesign)
      })
      .catch((error: unknown) => toast.error(errorMessage(error)))
  }, [signedIn, room.data?.planId, plan.data, design.isLoading, inDesign, roomId, queryClient])

  if (room.isError || takes.isError) {
    return (
      <EmptyState
        look="page"
        icon={ImageOffIcon}
        title={MESSAGES.roomNotFound}
        text={MESSAGES.roomMaybeRemoved}
        action={
          <Button size="lg" asChild>
            <Link to={ROUTES.build}>Open Builder</Link>
          </Button>
        }
      />
    )
  }

  // A room with only its own photo (an upload, a sample room) has nothing to choose from: it can be built in 3D.
  if (room.data && takes.data?.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 px-4 py-10 text-center sm:px-6" data-photo-only>
        <img src={apiUrl(room.data.photoUrl)} alt="" className="max-h-[60dvh] w-full rounded-2xl border bg-muted object-contain shadow-soft" />
        <div className="space-y-1.5">
          <h1 className="text-3xl font-semibold tracking-tight">Build this room in 3D</h1>
          <p className="text-pretty text-muted-foreground">
            The AI reads the photo into a 3D plan you can rearrange, refurnish and restyle, then photograph again.
          </p>
        </div>
        <BuildFromPhotoButton roomId={room.data.id} size="lg" />
      </div>
    )
  }

  if (!room.data || !takes.data || !shown) {
    return (
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[1fr_20rem]">
        <Skeleton className="min-h-80 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }

  const title = plan.data ? plan.data.name || ROOM_TYPE_NAMES[plan.data.roomType] : "Your photos"

  return (
    <div className="mx-auto grid w-full max-w-7xl flex-1 gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[1fr_20rem]" data-photos-page>
      <section className="flex min-w-0 flex-col gap-3" aria-label="Photos">
        <div className="flex flex-wrap items-center gap-2">
          <Breadcrumbs trailing>
            {signedIn && inDesign && design.data ? <Link to={ROUTES.designs}>My designs</Link> : <Link to={ROUTES.build}>Builder</Link>}
            {signedIn && inDesign && design.data && (
              <Link to={ROUTES.design} params={{ designId: design.data.id }} data-photos-design>
                {design.data.name}
              </Link>
            )}
            {signedIn && floor && (
              <Link to={ROUTES.design} params={{ designId: floor.designId }} search={{ floor: floor.id }}>
                {floor.name}
              </Link>
            )}
            {room.data.planId && (
              <Link to={ROUTES.plan} params={{ planId: room.data.planId }} data-photos-room>
                {title}
              </Link>
            )}
          </Breadcrumbs>
          <h1 className="min-w-0 truncate font-sans text-sm font-medium tracking-normal">Photos</h1>
          <div className="ml-auto flex items-center gap-2">
            {floor && (
              <Button size="sm" asChild>
                <Link to={ROUTES.design} params={{ designId: floor.designId }} search={{ floor: floor.id }} data-view-floor>
                  <LayersIcon data-icon="inline-start" />
                  View floor
                </Link>
              </Button>
            )}
            {signedIn && (
              <ShareToggle
                isPublic={room.data.isPublic}
                subject="room"
                explains="Its photos will be shown."
                pending={setPublic.isPending}
                onChange={(isPublic) => setPublic.mutateAsync({ id: room.data.id, isPublic })}
                size="sm"
              />
            )}
            {!signedIn && (
              <Button variant="outline" size="sm" asChild>
                <Link to={ROUTES.signIn} search={{ redirect: here }} data-photos-sign-in>
                  <LogInIcon data-icon="inline-start" />
                  Sign in to save
                </Link>
              </Button>
            )}
          </div>
        </div>

        {room.data.panorama && <RoomViewSwitch value={view} options={["photos", "360"]} onPick={setView} />}
        {room.data.panorama && view === "360" ? (
          <PanoramaViewer roomId={room.data.id} panorama={room.data.panorama} />
        ) : (
          <PhotoViewer
            takes={list}
            shown={index}
            onShow={show}
            imageClassName="max-h-[70dvh]"
            overlay={
              changing && (
                <div className="absolute inset-0 grid place-items-center bg-background/45 backdrop-blur-[2px]" data-photo-changing>
                  <LoaderCard label="Making the change" />
                </div>
              )
            }
          >
            {shown.id === room.data.chosenTakeId && <Badge variant="secondary">Room&apos;s photo</Badge>}
          </PhotoViewer>
        )}
        {shown.note && !(room.data.panorama && view === "360") && (
          <p className="max-w-prose text-sm whitespace-pre-line" data-photo-description>
            {shown.note}
          </p>
        )}
      </section>

      <aside className="flex flex-col gap-3" aria-label="What to do with this photo">
        <ChangeOption room={room.data} take={shown} onChanged={(made) => setShownId(made.id)} />
        <ChooseOption room={room.data} take={shown} busy={choosing} onChoose={() => void choose()} />
        <DescribeOption room={room.data} take={shown} />
        <DeleteOption only={list.length < 2} busy={deleteTake.isPending} onDelete={() => setConfirmingDelete(true)} />
      </aside>

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete this photo?"
        text={MESSAGES.deletePhotoText}
        action="Delete photo"
        pending={deleteTake.isPending}
        onConfirm={() => {
          const doomed = shown

          deleteTake.mutate(doomed.id, {
            onSuccess: () => {
              setConfirmingDelete(false)
              // The photo after it is shown (or, for the last, the one before).
              setShownId(list[index + 1]?.id ?? list[index - 1]?.id ?? null)
              toast.success(MESSAGES.photoDeleted)
            },
            onError: (error) => toast.error(errorMessage(error)),
          })
        }}
      />

    </div>
  )
}
