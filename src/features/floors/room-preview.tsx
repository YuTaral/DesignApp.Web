import { useState } from "react"

import { SwapIn } from "@/components/swap-in"
import { usePlan } from "@/features/builder/api"
import { PlanScenePicture } from "@/features/builder/views/plan-scene-picture"
import { RoomViewSwitch, type RoomView } from "@/features/photos/room-view-switch"
import type { PickerRoom } from "./types"
import { t } from "@/lib/i18n"

/**
 * A room as it would be picked: its photo or its 3D view, with a switch when it has both.
 * @param props.room - The room.
 */
export function RoomPreview({ room }: { room: PickerRoom }) {
  const [wanted, setView] = useState<RoomView>("photos")
  const plan = usePlan(room.planId ?? undefined).data
  // An unfurnished plan beside a photo would show an empty room, so it is offered only without one.
  const views: RoomView[] = [...(room.photoUrl ? (["photos"] as const) : []), ...(room.planId && (room.furnished || !room.photoUrl) ? (["3d"] as const) : [])]
  const view = views.includes(wanted) ? wanted : views[0]

  return (
    <div className="space-y-3" data-room-preview={view}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate font-medium">{room.name}</p>
        {views.length > 1 && <RoomViewSwitch value={view} options={views} onPick={setView} />}
      </div>
      <SwapIn swapKey={view}>
        {view === "3d" ? (
          <PlanScenePicture plan={plan} />
        ) : (
          <div className="overflow-hidden rounded-2xl border bg-muted">
            <img src={room.photoUrl ?? ""} alt={t("photos.photoOf", { name: room.name })} decoding="async" className="aspect-[4/3] w-full object-contain" />
          </div>
        )}
      </SwapIn>
    </div>
  )
}
