import { useEffect, useState } from "react"
import { useIsMutating } from "@tanstack/react-query"
import { useRouterState } from "@tanstack/react-router"

import { BlueprintLoader } from "@/components/blueprint-loader"
import { useBusyStore } from "@/stores/busy-store"

/** What the indicator says, also for screen readers. */
const LOADING = "Loading"

/** After this long (ms) a hold that never ends is let go, so the app can't stay stuck. */
const GIVE_UP_AFTER = 20000

/**
 * The global loading indicator: while the app changes page (its code or data loading), a request a click started is out (`holdForRequest`), a mutation marked
 * `meta: { blocking: true }` runs (sign in, sign out...) or a screen holds it (`useBusyWhile`), an invisible layer
 * takes every click and the Enter and Space keys so nothing can be started twice and, if it lasts more than a moment,
 * the blueprint loader (a floor plan sketching itself, then filling with color) shows in the middle of the screen over a softened page. A
 * quick change shows nothing but the held clicks. A hold that
 * lasts 20 seconds is let go.
 */
export function BusyOverlay() {
  const navigating = useRouterState({ select: (state) => state.isLoading || state.status === "pending" })
  const working = useIsMutating({ predicate: (mutation) => mutation.options.meta?.blocking === true }) > 0
  const held = useBusyStore((state) => state.count) > 0
  const wanted = navigating || working || held
  const [gaveUp, setGaveUp] = useState(false)
  const busy = wanted && !gaveUp

  useEffect(() => {
    if (!wanted) {
      return
    }

    const timer = window.setTimeout(() => setGaveUp(true), GIVE_UP_AFTER)

    return () => {
      window.clearTimeout(timer)
      setGaveUp(false)
    }
  }, [wanted])

  useEffect(() => {
    if (!busy) {
      return
    }

    const stop = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    window.addEventListener("keydown", stop, true)

    return () => window.removeEventListener("keydown", stop, true)
  }, [busy])

  if (!busy) {
    return null
  }

  return (
    <div className="busy-layer fixed inset-0 z-[100] flex cursor-progress items-center justify-center bg-background/50 backdrop-blur-[2px]" role="status" aria-live="polite" data-busy>
      <div className="busy-card flex flex-col items-center gap-3 rounded-2xl border bg-card/95 px-8 pt-6 pb-5 shadow-float">
        <BlueprintLoader label={LOADING} className="size-28 text-muted-foreground" />
        <p className="text-sm font-medium text-muted-foreground">{LOADING}…</p>
      </div>
    </div>
  )
}
