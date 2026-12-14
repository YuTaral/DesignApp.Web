import type { ReactNode } from "react"
import { motion, useReducedMotion } from "motion/react"

/** How far (px) a revealed block rises while it fades in. */
const RISE = 18

/**
 * Fades its content in and lifts it a little the first time it scrolls into view; with reduced motion it just shows.
 * @param props.as - The element it renders: a `div`, or an `li` inside a list.
 * @param props.delay - Seconds to wait before it starts, so blocks that enter together follow one another.
 * @param props.className - Classes for the wrapper.
 * @param props.children - What to reveal.
 * Any `data-*` attributes go on the element.
 */
export function Reveal({
  as = "div",
  delay = 0,
  className,
  children,
  ...data
}: { as?: "div" | "li"; delay?: number; className?: string; children: ReactNode } & { [name: `data-${string}`]: string }) {
  const reduced = useReducedMotion()
  const Plain = as
  const Moving = as === "li" ? motion.li : motion.div

  if (reduced) {
    return (
      <Plain {...data} className={className}>
        {children}
      </Plain>
    )
  }

  return (
    <Moving
      {...data}
      initial={{ opacity: 0, y: RISE }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      className={className}
    >
      {children}
    </Moving>
  )
}
