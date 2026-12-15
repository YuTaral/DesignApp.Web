import { CheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CompareSlider } from "@/features/home/compare-slider"
import { ROOM_TYPE, ROOM_TYPE_NAMES, type RoomType } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** Each pair was captured from the builder's default suggested layout at the same camera angle. */
const rooms = [ROOM_TYPE.LivingRoom, ROOM_TYPE.Kitchen, ROOM_TYPE.Bedroom, ROOM_TYPE.Bathroom]
const sizes = "(min-width: 1152px) 614px, (min-width: 1024px) 54vw, 95vw"

/** Load only the chosen room at comparison size. Both sides share the same 4:3 frame. */
function RoomPicture({ room, side }: { room: RoomType; side: "3d" | "photo" }) {
  const base = `/showcase/${room}-${side}`
  const description = side === "3d" ? t("home.view3d") : t("home.aiPhoto")

  return (
    <picture key={base}>
      <source type="image/avif" srcSet={`${base}-640.avif 640w, ${base}-1024.avif 1024w`} sizes={sizes} />
      <source type="image/webp" srcSet={`${base}-640.webp 640w, ${base}-1024.webp 1024w`} sizes={sizes} />
      <img src={`${base}.jpg`} alt={t("home.pictureAlt", { room: ROOM_TYPE_NAMES[room], view: description })}
        width={1024} height={768} fetchPriority="high" decoding="async" className="size-full object-cover" />
    </picture>
  )
}

/** Keep the divider where the visitor left it while switching between suggested rooms. */
export function RoomShowcase({ room, onChoose }: { room: RoomType; onChoose: (room: RoomType) => void }) {
  return (
    <div className="min-w-0 space-y-3">
      <CompareSlider
        className="aspect-[4/3] rounded-2xl border bg-muted shadow-float"
        beforeLabel={t("home.view3d")}
        afterLabel={t("home.aiPhoto")}
        before={<RoomPicture room={room} side="3d" />}
        after={<RoomPicture room={room} side="photo" />}
      />
      <div role="group" aria-label={t("home.suggestedLayouts")} className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-1.5 sm:gap-3">
        {rooms.map((type) => {
          const selected = type === room

          return (
            <Button key={type} variant="ghost" aria-pressed={selected} onClick={() => onChoose(type)}
              className="relative h-auto min-w-0 flex-col gap-1 rounded-xl px-0.5 py-1 text-xs whitespace-normal aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground aria-pressed:ring-1 aria-pressed:ring-primary sm:px-1 sm:text-sm">
              <img src={`/showcase/${type}-thumb.webp`} alt="" loading="lazy" decoding="async"
                width={288} height={216} className="aspect-[2/1] h-auto w-full rounded-lg object-cover" />
              {selected && (
                <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon aria-hidden />
                </span>
              )}
              {ROOM_TYPE_NAMES[type]}
            </Button>
          )
        })}
      </div>
    </div>
  )
}
