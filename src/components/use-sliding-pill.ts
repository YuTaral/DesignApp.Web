import { useEffect, useLayoutEffect, useRef, useState } from "react"

/** Where the chosen item is in its row. */
export type Pill = { left: number; top: number; width: number; height: number }

/** Moves the highlight at once. */
const atOnce = (step: () => void) => {
  step()

  return () => undefined
}

/**
 * A highlight that sits under the chosen item of a row and slides to the next one chosen (and follows it when the row
 * changes size).
 * @param selector - Finds the chosen item in the row.
 * @param schedule - Runs a move of the highlight after a new choice, returning its cancel; at once when missing. Keep
 *   it the same function between renders.
 * @returns `row` for the row, which must be positioned; `pill`, where the highlight goes (null until measured); and
 *   `sliding`, whether it should animate (not on its first place).
 */
export function useSlidingPill(selector: string, schedule: (step: () => void) => () => void = atOnce) {
  const row = useRef<HTMLDivElement>(null)
  const [pill, setPill] = useState<Pill | null>(null)
  const [sliding, setSliding] = useState(false)
  const placed = useRef(false)

  useLayoutEffect(() => {
    const element = row.current
    const place = () => {
      const item = element?.querySelector<HTMLElement>(selector)

      setPill(item ? { left: item.offsetLeft, top: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight } : null)
    }
    // The first place is taken at once; after that the highlight moves as scheduled.
    const cancel = placed.current ? schedule(place) : atOnce(place)

    placed.current = true

    if (!element) {
      return cancel
    }

    const watcher = new ResizeObserver(place)

    watcher.observe(element)

    return () => {
      cancel()
      watcher.disconnect()
    }
  }, [selector, schedule])

  useEffect(() => {
    if (pill && !sliding) {
      const frame = requestAnimationFrame(() => setSliding(true))

      return () => cancelAnimationFrame(frame)
    }
  }, [pill, sliding])

  return { row, pill, sliding }
}
