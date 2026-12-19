import { useEffect, useRef, useState, type PointerEvent } from "react"
import { Link } from "@tanstack/react-router"
import { ArrowRightIcon, BedDoubleIcon, BuildingIcon, HomeIcon, MoveHorizontalIcon, SofaIcon } from "lucide-react"
import { useReducedMotion } from "motion/react"

import { Button } from "@/components/ui/button"
import { BUILD_KIND, ROUTES, type FloorHome } from "@/lib/constants"
import { HOME } from "./home-constants"
import { t } from "@/lib/i18n"

/** The homes' names and icons. */
const NAMES = {
  studio: { icon: SofaIcon, name: "floors.homeStudio" },
  oneBed: { icon: BedDoubleIcon, name: "floors.homeOneBed" },
  twoBed: { icon: HomeIcon, name: "floors.homeTwoBed" },
  family: { icon: BuildingIcon, name: "floors.homeFamily" },
} as const

/**
 * The picture of a starter home's floor at one of its turns.
 * @param home - The home.
 * @param frame - The turn, from 0.
 */
function framePath(home: FloorHome, frame: number) {
  return `/home/floor-${home}-${frame}.jpg`
}

/**
 * A whole home from above, turning slowly (drag it to turn it yourself), with a choice of four starter homes; Build this
 * home opens the floor builder with that home ready to create.
 */
export function FloorShowcase() {
  const [home, setHome] = useState<(typeof HOME.floor.homes)[number]>("oneBed")
  const [frame, setFrame] = useState(0)
  const [held, setHeld] = useState(false)
  const reduced = useReducedMotion()
  const drag = useRef<{ x: number; frame: number } | null>(null)
  const { frames, frameMs, dragPx } = HOME.floor

  // The next turn comes every moment, until the visitor holds the picture or prefers no motion.
  useEffect(() => {
    if (reduced || held) {
      return
    }

    const timer = window.setInterval(() => setFrame((current) => (current + 1) % frames), frameMs)

    return () => window.clearInterval(timer)
  }, [reduced, held, frames, frameMs])

  // The chosen home's pictures are loaded together, so the turn doesn't stutter.
  useEffect(() => {
    for (let n = 0; n < frames; n++) {
      new Image().src = framePath(home, n)
    }
  }, [home, frames])

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) {
      return
    }

    const turns = Math.round((event.clientX - drag.current.x) / dragPx)

    setFrame((((drag.current.frame - turns) % frames) + frames) % frames)
  }

  return (
    <section aria-labelledby="floor-heading" className="grid items-center gap-6 lg:grid-cols-[2fr_3fr] lg:gap-10" data-floor-showcase>
      <div className="space-y-4 text-center lg:text-left">
        <h2 id="floor-heading" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {t("home.floorTitle")}
        </h2>
        <p className="text-pretty text-muted-foreground">{t("home.floorText")}</p>
        <div role="radiogroup" aria-label={t("floors.home")} className="flex flex-wrap justify-center gap-2 lg:justify-start">
          {HOME.floor.homes.map((option) => {
            const { icon: Icon, name } = NAMES[option]

            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={home === option}
                data-home-chip={option}
                onClick={() => {
                  setHome(option)
                  setFrame(0)
                }}
                className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:border-primary aria-checked:bg-accent aria-checked:text-accent-foreground"
              >
                <Icon className="size-4" aria-hidden />
                {t(name)}
              </button>
            )
          })}
        </div>
        <Button size="lg" asChild>
          <Link to={ROUTES.build} search={{ kind: BUILD_KIND.Floor, home }} data-build-home>
            {t("home.buildThisHome")}
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </Button>
      </div>
      <div
        className="relative aspect-[4/3] cursor-grab touch-pan-y select-none overflow-hidden rounded-3xl border bg-[#f4f2ec] shadow-float active:cursor-grabbing"
        role="img"
        aria-label={t("home.floorAlt", { home: t(NAMES[home].name) })}
        data-floor-picture
        data-floor-frame={frame}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { x: event.clientX, frame }
          setHeld(true)
        }}
        onPointerMove={move}
        onPointerUp={() => {
          drag.current = null
          setHeld(false)
        }}
        onPointerCancel={() => {
          drag.current = null
          setHeld(false)
        }}
      >
        <img src={framePath(home, frame)} alt="" width={565} height={424} draggable={false} className="size-full object-cover" />
        <span className="pointer-events-none absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-soft backdrop-blur">
          <MoveHorizontalIcon className="size-3.5" aria-hidden />
          {t("home.dragToTurn")}
        </span>
      </div>
    </section>
  )
}
