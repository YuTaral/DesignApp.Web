import { useEffect } from "react"
import { create } from "zustand"

/** The work (besides page changes) that holds the whole app until it is done, so a second click can't start it again. */
type BusyState = {
  /** How many pieces of work are running. */
  count: number
  /** Adds (1) or removes (-1) one piece of work. */
  change: (by: 1 | -1) => void
}

/** Store behind `useBusyWhile` and the global loading indicator. */
export const useBusyStore = create<BusyState>((set) => ({
  count: 0,
  change: (by) => set((state) => ({ count: Math.max(0, state.count + by) })),
}))

/**
 * Holds the whole app (the global loading indicator, clicks and Enter blocked) for as long as `active` is true.
 * @param active - Whether the work is running.
 */
export function useBusyWhile(active: boolean) {
  const change = useBusyStore((state) => state.change)

  useEffect(() => {
    if (!active) {
      return
    }

    change(1)

    return () => change(-1)
  }, [active, change])
}

/** A request that starts this soon (ms) after a click is taken as that click's, and holds the app. */
const CLICK_WINDOW = 400

/** How long (ms) the hold outlasts the request, so the page change it brings starts before clicks are allowed again. */
const RELEASE_DELAY = 150

/** When the last click happened (ms since the page loaded), or 0 for none yet. */
let lastClick = 0

if (typeof window !== "undefined") {
  window.addEventListener(
    "click",
    () => {
      lastClick = performance.now()
    },
    true
  )
}

/**
 * Holds the whole app while a request that a click started is out (not an upload or a photo being made, which show their
 * own progress and a Cancel), so the click can't be repeated. A request nobody clicked for (a save a moment after an
 * edit, a refresh) holds nothing.
 * @param body - The request's body: a form (an upload) holds nothing.
 * @returns Lets the app go again when the request is done; call it once.
 */
export function holdForRequest(body: BodyInit | undefined) {
  const clicked = performance.now() - lastClick < CLICK_WINDOW

  if (!clicked || lastClick === 0 || body instanceof FormData) {
    return () => undefined
  }

  const { change } = useBusyStore.getState()

  change(1)

  return () => {
    window.setTimeout(() => change(-1), RELEASE_DELAY)
  }
}
