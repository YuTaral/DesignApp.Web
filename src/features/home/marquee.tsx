import { RoomTypeDot } from "@/components/room-type-badge"
import { ROOM_TYPE_NAMES, type RoomType } from "@/lib/constants"

/** The room types, run together, once for the strip and once more (hidden from screen readers) so it loops without a gap. */
const TYPES = Object.keys(ROOM_TYPE_NAMES) as RoomType[]
const NAMES = TYPES.map((type) => ROOM_TYPE_NAMES[type])

/** A slow strip of the room types under the hero. It stops under the pointer, and just wraps (still) with reduced motion. */
export function Marquee() {
  return (
    <div
      className="marquee group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
      aria-label={`Rooms you can build: ${NAMES.join(", ")}`}
      role="group"
      data-marquee
    >
      <div className="marquee-track flex w-max gap-3 group-hover:[animation-play-state:paused]">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 gap-3" aria-hidden={copy === 1}>
            {TYPES.map((type) => (
              <li key={type} className="flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground shadow-soft">
                <RoomTypeDot type={type} />
                {ROOM_TYPE_NAMES[type]}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
