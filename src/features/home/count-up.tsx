import { useEffect, useRef } from "react"
import { animate, useInView, useReducedMotion } from "motion/react"

import { HOME } from "@/features/home/home-constants"

/**
 * A whole number that counts up from 0 the first time it is in view (it just shows with reduced motion).
 * @param props.value - The number it ends on.
 */
export function CountUp({ value }: { value: number }) {
  const element = useRef<HTMLSpanElement>(null)
  const seen = useInView(element, { once: true })
  const reduced = useReducedMotion()

  useEffect(() => {
    const target = element.current

    if (!target || !seen || reduced) {
      return
    }

    const controls = animate(0, value, {
      duration: HOME.countSeconds,
      ease: "easeOut",
      onUpdate: (current) => {
        target.textContent = String(Math.round(current))
      },
    })

    return () => controls.stop()
  }, [seen, reduced, value])

  return <span ref={element}>{value}</span>
}
