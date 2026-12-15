import { useEffect, useRef } from "react"
import { ChevronsLeftRightIcon } from "lucide-react"
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react"

import { HOME } from "@/features/home/home-constants"
import { t } from "@/lib/i18n"

/**
 * A before/after picture: `before` fills the box and `after` is uncovered from the right by a draggable divider. It
 * sweeps once, by itself, the first time it is in view (not with reduced motion), and stops as soon as it is touched.
 * The divider is also a slider for the keyboard and screen readers.
 * @param props.before - The picture on the left of the divider.
 * @param props.after - The picture on the right of the divider.
 * @param props.beforeLabel - What the left side is, as a small caption.
 * @param props.afterLabel - What the right side is, as a small caption.
 * @param props.className - Classes for the box (its aspect ratio and radius).
 */
export function CompareSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  className,
}: {
  before: React.ReactNode
  after: React.ReactNode
  beforeLabel: string
  afterLabel: string
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const position = useMotionValue<number>(HOME.compare.start)
  const sweep = useRef<ReturnType<typeof animate> | null>(null)
  const interacted = useRef(false)
  const reduced = useReducedMotion()
  const seen = useInView(box, { once: true, amount: 0.6 })
  const clip = useTransform(position, (value) => `inset(0 0 0 ${value}%)`)
  const left = useTransform(position, (value) => `${value}%`)

  // Keeps the keyboard slider in step with the divider, whoever moved it.
  useMotionValueEvent(position, "change", (value) => {
    if (range.current) {
      range.current.value = String(Math.round(value))
    }
  })

  useEffect(() => {
    if (!seen || reduced || interacted.current) {
      return
    }

    sweep.current = animate(position, HOME.compare.sweep, { duration: HOME.compare.sweepSeconds, ease: "easeInOut" })

    return () => sweep.current?.stop()
  }, [seen, reduced, position])

  const moveTo = (clientX: number) => {
    const rect = box.current?.getBoundingClientRect()

    if (!rect || rect.width === 0) {
      return
    }

    interacted.current = true
    sweep.current?.stop()
    position.set(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)))
  }

  return (
    <div
      onDragStart={(event) => event.preventDefault()}
      ref={box}
      data-compare
      className={`relative focus-within:ring-3 focus-within:ring-ring/50 touch-pan-y select-none overflow-hidden ${className ?? ""}`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        moveTo(event.clientX)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          moveTo(event.clientX)
        }
      }}
    >
      <div className="absolute inset-0">{before}</div>
      <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
        {after}
      </motion.div>
      <span className="pointer-events-none absolute top-3 z-10 left-3 rounded-full bg-background/95 px-2.5 py-1 text-xs font-medium text-foreground shadow-soft backdrop-blur">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute top-3 z-10 right-3 rounded-full bg-background/95 px-2.5 py-1 text-xs font-medium text-primary shadow-soft backdrop-blur">
        {afterLabel}
      </span>
      <motion.div className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-background shadow-soft" style={{ left }}>
        <span className="absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-primary shadow-float">
          <ChevronsLeftRightIcon className="size-5" aria-hidden />
        </span>
      </motion.div>
      <input
        ref={range}
        type="range"
        min={0}
        max={100}
        step={HOME.compare.step}
        defaultValue={HOME.compare.start}
        aria-label={t("home.compare", { before: beforeLabel, after: afterLabel })}
        data-compare-range
        className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        onFocus={() => {
          interacted.current = true
          sweep.current?.stop()
        }}
        onChange={(event) => {
          sweep.current?.stop()
          position.set(Number(event.target.value))
        }}
      />
    </div>
  )
}
