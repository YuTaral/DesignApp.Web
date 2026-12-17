import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"

import { DotLoader } from "@/components/dot-loader"
import { t } from "@/lib/i18n"

/** What the wait says, one after another; the last one stays. */
const SAYINGS = ["redesign.wait1", "redesign.wait2", "redesign.wait3", "redesign.wait4", "redesign.wait5"] as const
/** How long (ms) each saying stays. */
const SAYING_MS = 3200

/** Over the photo while the AI works: a light sweeping across it, the dot loader and what is going on. */
export function Redesigning() {
  const [at, setAt] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAt((now) => Math.min(now + 1, SAYINGS.length - 1))
    }, SAYING_MS)

    return () => window.clearInterval(timer)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl bg-background/45 backdrop-blur-[3px]"
      role="status"
      data-redesigning
    >
      <div className="photo-sweep" aria-hidden />
      <DotLoader label={t(SAYINGS[at])} />
      <div className="relative rounded-full bg-background/90 px-4 py-1.5 text-sm font-medium shadow-soft">
        <AnimatePresence mode="wait">
          <motion.p key={at} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            {t(SAYINGS[at])}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
