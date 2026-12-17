import { useEffect } from "react"
import { ChevronsLeftRightIcon } from "lucide-react"
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useTransform } from "motion/react"

import { t } from "@/lib/i18n"

/** The reveal when a result arrives: the line sweeps across the new photo, then settles in the middle. */
const REVEAL = { from: 100, over: [100, 6, 50], times: [0, 0.6, 1], seconds: 2.2, delay: 0.25 }
const MIDDLE = 50

/** Style of the Before and After labels in the photo's corners. */
const labelClass = "pointer-events-none absolute top-3 rounded-full bg-background/85 px-3 py-1 text-xs font-medium shadow-soft backdrop-blur-sm"

/**
 * Two photos on top of each other with a line to drag between them: the old one left of it, the new one right. A new
 * `after` sweeps in. The drag is a real range input, so touch and the arrow keys work.
 * @param props.before - Address of the photo as it was.
 * @param props.after - Address of the redesigned photo.
 */
export function BeforeAfter({ before, after }: { before: string; after: string }) {
  const reduced = useReducedMotion()
  const split = useMotionValue<number>(REVEAL.from)
  const rest = useTransform(split, (at) => 100 - at)
  const clip = useMotionTemplate`inset(0 ${rest}% 0 0)`
  const left = useMotionTemplate`${split}%`
  const beforeLabel = useTransform(split, [8, 22], [0, 1])
  const afterLabel = useTransform(split, [78, 92], [1, 0])

  useEffect(() => {
    if (reduced) {
      split.set(MIDDLE)

      return
    }

    split.set(REVEAL.from)
    const playing = animate(split, REVEAL.over, { duration: REVEAL.seconds, times: REVEAL.times, ease: [0.65, 0, 0.35, 1], delay: REVEAL.delay })

    return () => playing.stop()
  }, [after, reduced, split])

  return (
    <div className="group relative w-fit max-w-full overflow-hidden rounded-2xl border bg-muted shadow-float select-none" data-before-after>
      <img src={after} alt={t("redesign.after")} className="block max-h-[70dvh] max-w-full" draggable={false} />
      <motion.img src={before} alt={t("redesign.before")} className="absolute inset-0 size-full object-cover" style={{ clipPath: clip }} draggable={false} />
      <motion.span className={`${labelClass} left-3`} style={{ opacity: beforeLabel }} aria-hidden>
        {t("redesign.before")}
      </motion.span>
      <motion.span className={`${labelClass} right-3`} style={{ opacity: afterLabel }} aria-hidden>
        {t("redesign.after")}
      </motion.span>
      <motion.div className="pointer-events-none absolute inset-y-0 w-0" style={{ left }} aria-hidden>
        <div className="absolute inset-y-0 -left-px w-0.5 bg-background shadow-float" />
        <div className="absolute top-1/2 -left-5 flex size-10 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-primary shadow-float transition-transform duration-200 group-hover:scale-110 group-has-[input:focus-visible]:ring-3 group-has-[input:focus-visible]:ring-ring/50 motion-reduce:transition-none">
          <ChevronsLeftRightIcon className="size-5" />
        </div>
      </motion.div>
      <input
        type="range"
        min={0}
        max={100}
        defaultValue={MIDDLE}
        aria-label={t("redesign.compare")}
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        onPointerDown={(event) => {
          split.stop()
          event.currentTarget.value = String(Math.round(split.get()))
        }}
        onChange={(event) => {
          split.stop()
          split.set(Number(event.target.value))
        }}
        data-compare-slider
      />
    </div>
  )
}
