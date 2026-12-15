import { useBuilderStore } from "../room/builder-store"
import type { Plan } from "../types"
import { CornerChoice } from "./corner-choice"
import { cameraSpotOf, cameraStand } from "../room/room-outline"
import { WallChoice } from "../inspector/wall-choice"
import { t } from "@/lib/i18n"

/** The captions and screen-reader names of the view's two choices, by where they are shown. */
const WORDS = {
  panel: { wall: "builder.panelWall", wallLabel: "builder.panelWallLabel", corner: "builder.takenFrom", cornerLabel: "builder.panelCornerLabel" },
  view: { wall: "builder.lookingAt", wallLabel: "builder.wallInView", corner: "builder.takenFrom", cornerLabel: "builder.cameraStands" },
} as const

/**
 * Which wall the photo looks at and where it is taken from, each with its caption above it.
 * @param props.plan - The room.
 * @param props.place - "panel": in the room's settings, one under the other with bold captions; "view": under the 3D
 * view, centered with small captions, side by side when there is room.
 */
export function ViewChoice({ plan, place }: { plan: Plan; place: "panel" | "view" }) {
  const setRoom = useBuilderStore((state) => state.setRoom)
  const words = WORDS[place]
  const caption = place === "panel" ? "text-sm font-medium" : "text-xs text-muted-foreground"
  const group = place === "panel" ? "space-y-2" : "flex flex-col items-center gap-1"
  const wall = <WallChoice plan={plan} value={plan.view} label={t(words.wallLabel)} onPick={(view) => setRoom({ view })} />
  const corner = (
    <CornerChoice value={cameraStand(plan).corner} label={t(words.cornerLabel)} spot={!!cameraSpotOf(plan)} onPick={(corner) => setRoom({ corner })} />
  )

  if (place === "panel") {
    return (
      <>
        <div className={group}>
          <p className={caption}>{t(words.wall)}</p>
          {wall}
        </div>
        <div className={group}>
          <p className={caption}>{t(words.corner)}</p>
          {corner}
        </div>
      </>
    )
  }

  return (
    <div className="flex flex-wrap items-end justify-center gap-x-6 gap-y-3 text-sm">
      <div className={group}>
        <span className={caption}>{t(words.wall)}</span>
        {wall}
      </div>
      <div className={group}>
        <span className={caption}>{t(words.corner)}</span>
        {corner}
      </div>
    </div>
  )
}
