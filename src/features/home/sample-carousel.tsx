import { useRef } from "react"
import { Link } from "@tanstack/react-router"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HOME } from "@/features/home/home-constants"
import { useLibrary } from "@/features/library/api"
import { apiUrl } from "@/lib/api"
import { ROUTES } from "@/lib/constants"

/**
 * A row of sample rooms to scroll through, with a style badge on each and arrows at the top: the same room in every
 * house comes one after another, so the row mixes styles. Snaps to a card; nothing shows while the library loads.
 * @param props.designId - The design a tried room should go into (Add room on a design's page), if any.
 */
export function SampleCarousel({ designId }: { designId?: string }) {
  const houses = useLibrary().data ?? []
  const row = useRef<HTMLUListElement>(null)

  if (houses.length === 0) {
    return null
  }

  const longest = Math.max(...houses.map((house) => house.rooms.length))
  const cards = Array.from({ length: longest }, (_, index) => index)
    .flatMap((index) => houses.flatMap((house) => (house.rooms[index] ? [{ house, room: house.rooms[index] }] : [])))
    .slice(0, HOME.carouselCount)
  const scrollRow = (direction: -1 | 1) => {
    const element = row.current

    if (!element) {
      return
    }

    element.scrollBy({ left: direction * element.clientWidth * HOME.carouselScroll, behavior: "smooth" })
  }

  return (
    <section aria-labelledby="carousel-heading" className="space-y-5" data-sample-carousel>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Sample houses</p>
          <h2 id="carousel-heading" className="mt-1 text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            Rooms to try in 3D
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Scroll left" onClick={() => scrollRow(-1)}>
            <ArrowLeftIcon />
          </Button>
          <Button variant="outline" size="icon" aria-label="Scroll right" onClick={() => scrollRow(1)}>
            <ArrowRightIcon />
          </Button>
        </div>
      </div>
      <ul ref={row} className="-mx-4 flex [mask-image:linear-gradient(to_right,transparent,black_2%,black_97%,transparent)] snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-3 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
        {cards.map(({ house, room }) => (
          <li key={`${house.id}-${room.id}`} className="w-64 shrink-0 snap-start sm:w-72">
            <Link
              to={ROUTES.library}
              search={{ design: designId, house: house.id }}
              className="group block overflow-hidden rounded-2xl border bg-card shadow-soft outline-none transition-all hover:-translate-y-0.5 hover:shadow-float focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={apiUrl(room.layouts[0].thumbnailUrl)}
                  alt={`${room.title}, ${house.name}`}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
                <span className="absolute top-3 left-3 rounded-full bg-background px-2.5 py-1 text-[11px] font-medium tracking-wide text-primary uppercase shadow-soft backdrop-blur">
                  {house.style}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{room.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{house.name}</p>
                </div>
                <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
