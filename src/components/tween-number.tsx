import { useEffect, useRef } from "react"
import { animate, useReducedMotion } from "motion/react"

/** How long (seconds) a number takes to roll to a new value. */
const ROLL_SECONDS = 0.6

/**
 * A whole number that rolls from what it showed to its new value when it changes (it just shows with reduced motion).
 * @param props.value - The number to end on.
 */
export function TweenNumber({ value }: { value: number }) {
  const element = useRef<HTMLSpanElement>(null)
  const shown = useRef(value)
  const reduced = useReducedMotion()

  useEffect(() => {
    const target = element.current

    if (!target || reduced || shown.current === value) {
      shown.current = value

      if (target) {
        target.textContent = String(value)
      }

      return
    }

    const controls = animate(shown.current, value, {
      duration: ROLL_SECONDS,
      ease: "easeOut",
      onUpdate: (current) => {
        shown.current = current
        target.textContent = String(Math.round(current))
      },
    })

    return () => controls.stop()
  }, [value, reduced])

  return <span ref={element}>{value}</span>
}
