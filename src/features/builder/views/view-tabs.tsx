import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { BoxIcon, LampCeilingIcon, MapIcon, PanelTopIcon } from "lucide-react"
import { cn } from "cn"

/** The middle of the builder: the floor plan, one wall seen straight on, the ceiling, or the 3D view. */
export type BuilderView = "plan" | "wall" | "ceiling" | "3d"

/** The tabs, left to right: their order also gives the direction a new view slides in from. */
const TABS = [
  ["plan", "Plan", MapIcon],
  ["wall", "Wall", PanelTopIcon],
  ["ceiling", "Ceiling", LampCeilingIcon],
  ["3d", "3D view", BoxIcon],
] as const

/** Where each view comes among the tabs. */
const ORDER: Record<BuilderView, number> = { plan: 0, wall: 1, ceiling: 2, "3d": 3 }

/** How long a new view takes to come in, in milliseconds. */
const SWITCH_MS = 280

/**
 * Runs a step once the next frame has been painted. Opening the 3D view builds its scene first (about half a second),
 * so an animation started at once would be over before anything is drawn.
 * @param step - What to run.
 * @returns A function that cancels it.
 */
function afterPaint(step: () => void) {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(step)
  })

  return () => cancelAnimationFrame(frame)
}

/**
 * The view tabs: a highlight slides under the chosen one (and follows it when the row changes width).
 * @param props.view - The view shown.
 * @param props.onOpen - Opens a view.
 */
export function ViewTabs({ view, onOpen }: { view: BuilderView; onOpen: (view: BuilderView) => void }) {
  const list = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  // The first place is taken at once; after that the highlight slides.
  const [sliding, setSliding] = useState(false)
  const placed = useRef(false)

  useLayoutEffect(() => {
    const row = list.current
    const place = () => {
      const tab = row?.querySelector<HTMLElement>(`[data-view-tab="${view}"]`)

      if (tab) {
        setPill({ left: tab.offsetLeft, width: tab.offsetWidth })
      }
    }
    // The first place is taken at once; a new tab's highlight moves once the new view is drawn, with its animation.
    const cancel = placed.current ? afterPaint(place) : () => undefined

    if (!placed.current) {
      place()
    }

    placed.current = true

    if (!row) {
      return cancel
    }

    const watcher = new ResizeObserver(place)

    watcher.observe(row)

    return () => {
      cancel()
      watcher.disconnect()
    }
  }, [view])

  useEffect(() => {
    if (pill && !sliding) {
      const frame = requestAnimationFrame(() => setSliding(true))

      return () => cancelAnimationFrame(frame)
    }
  }, [pill, sliding])

  return (
    <div ref={list} role="tablist" aria-label="View" className="relative flex w-full gap-1 rounded-xl border bg-muted/40 p-1 text-sm sm:w-auto">
      {pill && (
        <span
          aria-hidden
          className={cn("absolute inset-y-1 rounded-lg bg-card shadow-soft", sliding && "transition-[left,width] duration-300 ease-out motion-reduce:transition-none")}
          style={{ left: pill.left, width: pill.width }}
          data-view-pill
        />
      )}
      {TABS.map(([value, label, Icon]) => (
        <button
          key={value}
          type="button"
          role="tab"
          aria-selected={view === value}
          onClick={() => onOpen(value)}
          className={cn(
            "relative flex flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 font-medium sm:px-3 outline-none transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-ring/50",
            view === value ? "text-foreground" : "text-muted-foreground hover:text-foreground"
          )}
          data-view-tab={value}
        >
          <Icon className="hidden size-4 min-[360px]:block" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )
}

/**
 * The view under the tabs: when another tab opens, its view fades in, sliding a little from the side of its tab (from
 * the right when it is to the right of the last one) and coming into focus. The view stays mounted, so the 3D scene
 * isn't rebuilt between the Ceiling and 3D tabs. Without animation (reduced motion) it just changes.
 * @param props.view - The view shown.
 * @param props.children - The view.
 */
export function ViewStage({ view, children }: { view: BuilderView; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null)
  const last = useRef(view)

  useLayoutEffect(() => {
    const element = stage.current
    const before = last.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    last.current = view

    if (!element || before === view || still) {
      return
    }

    const from = ORDER[view] > ORDER[before] ? 14 : -14
    const motion = element.animate(
      [
        { opacity: 0, transform: `translateX(${from}px) scale(0.99)`, filter: "blur(4px)" },
        { opacity: 1, transform: "none", filter: "none" },
      ],
      { duration: SWITCH_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
    )

    // Held at its start (hidden) until the new view has been drawn, then played.
    motion.pause()

    const cancel = afterPaint(() => motion.play())

    return () => {
      cancel()
      motion.cancel()
    }
  }, [view])

  return (
    <div ref={stage} className="size-full" data-view-stage={view}>
      {children}
    </div>
  )
}
