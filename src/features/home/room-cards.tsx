import { Link } from "@tanstack/react-router"
import { ArrowRightIcon } from "lucide-react"
import { cn } from "cn"

import { HOME } from "@/features/home/home-constants"
import { useLibrary } from "@/features/library/api"
import { apiUrl } from "@/lib/api"
import { ROUTES } from "@/lib/constants"

/**
 * "Pick a room": tall photo cards for the main rooms of the sample houses, each with how many styles it has and an
 * arrow, opening the sample houses. Nothing shows while the library loads.
 * @param props.designId - The design a tried room should go into (Add room on a design's page), if any.
 */
export function RoomCards({ designId }: { designId?: string }) {
  const houses = useLibrary().data ?? []
  const first = houses[0]

  if (!first) {
    return null
  }

  const rooms = HOME.roomCardIds.flatMap((id) => first.rooms.filter((room) => room.id === id))

  return (
    <section aria-labelledby="rooms-heading" className="space-y-6" data-room-cards>
      <div className="text-center">
        <p className="text-sm font-medium text-primary">Collections</p>
        <h2 id="rooms-heading" className="mt-1 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Start from any room
        </h2>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-5">
        {rooms.map((room, index) => {
          // An odd last card is wide on a phone, so the two columns end flush.
          const wide = index === rooms.length - 1 && rooms.length % 2 === 1

          return (
            <li key={room.id} className={cn(wide && "col-span-2 md:col-span-1")}>
              <Link
                to={ROUTES.library}
                search={{ design: designId, house: undefined }}
                className={cn("group relative block overflow-hidden rounded-2xl border bg-card shadow-soft outline-none transition-all hover:-translate-y-0.5 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50", wide ? "aspect-[2/1] md:aspect-[3/4]" : "aspect-[3/4]")}
              >
                <img
                  src={apiUrl(room.layouts[0].thumbnailUrl)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" aria-hidden />
                <div className="absolute inset-x-0 bottom-0 p-3.5 text-white sm:p-4">
                  <p className="font-heading text-lg font-semibold tracking-tight">{room.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-white/85">
                    {houses.length} styles
                    <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
                  </p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
