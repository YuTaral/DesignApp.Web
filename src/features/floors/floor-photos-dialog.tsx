import { useState } from "react"
import { Link } from "@tanstack/react-router"

import { SwapIn } from "@/components/swap-in"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import type { Plan } from "@/features/builder/types"
import { PlanScenePicture } from "@/features/builder/views/plan-scene-picture"
import { PhotoViewer } from "@/features/photos/photo-viewer"
import { RoomViewSwitch, type RoomView } from "@/features/photos/room-view-switch"
import { ROOM_TYPE_NAMES, ROUTES } from "@/lib/constants"
import { usePlanPhotos } from "./api"
import { t } from "@/lib/i18n"

/**
 * A room of a floor seen as its photos, and in 3D when its plan has objects (an automatic room's furniture exists only
 * in its photos).
 * @param props.plan - The room; the dialog is closed while null.
 * @param props.onClose - Closes it.
 */
export function FloorPhotosDialog({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  return (
    <Dialog open={plan !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl" data-floor-photos-dialog>
        {plan && <RoomLook plan={plan} />}
      </DialogContent>
    </Dialog>
  )
}

/**
 * The heading, switch and picture of {@link FloorPhotosDialog}.
 * @param props.plan - The room.
 */
function RoomLook({ plan }: { plan: Plan }) {
  const { takes, chosen, loading, failed } = usePlanPhotos(plan.id)
  const [wanted, setView] = useState<RoomView>("photos")
  const [shownId, setShownId] = useState<string | null>(null)
  const views: RoomView[] = [...(takes.length > 0 ? (["photos"] as const) : []), ...(plan.items.length > 0 ? (["3d"] as const) : [])]
  const view = views.includes(wanted) ? wanted : views[0]
  const index = Math.max(0, takes.findIndex((take) => take.id === (shownId ?? chosen)))

  return (
    <>
      <DialogHeader>
        <DialogTitle className="truncate pr-8">{plan.name || ROOM_TYPE_NAMES[plan.roomType]}</DialogTitle>
        <DialogDescription>
          {plan.width} × {plan.length} {t("unit.m")}
        </DialogDescription>
      </DialogHeader>
      {failed ? (
        <p className="text-sm text-destructive" role="alert">
          This room&apos;s photos couldn&apos;t be loaded. Close this and try again.
        </p>
      ) : loading ? (
        <Skeleton className="aspect-[4/3] w-full" />
      ) : !view ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-sm text-muted-foreground" data-floor-no-photos>
            {t("photos.thereAreNoPhotos")}
          </p>
          <Button asChild>
            <Link to={ROUTES.plan} params={{ planId: plan.id }}>
              {t("photos.openRoom")}
            </Link>
          </Button>
        </div>
      ) : (
        <div className="min-w-0 space-y-3">
          {views.length > 1 && <RoomViewSwitch value={view} options={views} onPick={setView} />}
          <SwapIn swapKey={view}>
            {view === "3d" ? (
              <PlanScenePicture plan={plan} />
            ) : (
              <PhotoViewer takes={takes} shown={index} onShow={(position) => setShownId(takes[position]?.id ?? null)} imageClassName="max-h-[55dvh]" />
            )}
          </SwapIn>
        </div>
      )}
    </>
  )
}
