import { useEffect, useRef, useState } from "react"
import { animate, AnimatePresence, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react"

import { HOME } from "@/features/home/home-constants"

/** One sweep's length in the loop's position: the new photo comes in over the first, the old one back over the second. */
const SWEEP = 2

/**
 * How far the running sweep is, from 0 (top left corner) to 1 (bottom right corner).
 * @param position - The loop's position, from 0 to twice {@link SWEEP}.
 */
function progressAt(position: number) {
  return (position <= SWEEP ? position : position - SWEEP) / SWEEP
}

/**
 * Where the light front is along the diagonal, in percent. It starts and ends outside the box, so its soft edge does too.
 * @param position - The loop's position.
 */
function frontAt(position: number) {
  const { edge } = HOME.diagonal

  return progressAt(position) * (100 + 2 * edge) - edge
}

/**
 * The new photo's mask: it shows behind the front while it comes in, ahead of it while the old one comes back.
 * @param position - The loop's position.
 */
function maskAt(position: number) {
  const { edge } = HOME.diagonal
  const front = frontAt(position)
  const [behind, ahead] = position <= SWEEP ? ["black", "transparent"] : ["transparent", "black"]

  return `linear-gradient(to bottom right, ${behind} ${front - edge}%, ${ahead} ${front + edge}%)`
}

/**
 * The fine line of light that travels with the front, with a faint falloff on both sides.
 * @param position - The loop's position.
 */
function beamAt(position: number) {
  const front = frontAt(position)
  const white = (alpha: number) => `rgb(255 255 255 / ${alpha})`

  return `linear-gradient(to bottom right, transparent ${front - 7}%, ${white(0.1)} ${front - 2}%, ${white(0.22)} ${front - 0.5}%, ${white(0.9)} ${front - 0.12}%, ${white(0.9)} ${front + 0.12}%, ${white(0.22)} ${front + 0.5}%, ${white(0.1)} ${front + 2}%, transparent ${front + 7}%)`
}

/**
 * How strong the light is: nothing at rest, full through the middle of a sweep.
 * @param position - The loop's position.
 */
function glowAt(position: number) {
  return Math.min(1, Math.sin(progressAt(position) * Math.PI) * 2.5)
}

/**
 * Two photos of one place, taking turns: a fine line of light runs from the top left to the bottom right and
 * melts one photo into the other behind it. It plays while in view; with reduced motion both show, split along the diagonal.
 * @param props.before - The first photo.
 * @param props.after - The photo it turns into.
 * @param props.beforeLabel - What the first photo is, as a small caption.
 * @param props.afterLabel - What the second photo is, as a small caption.
 * @param props.className - Classes for the box (its aspect ratio and radius).
 */
export function DiagonalReveal({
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
  const position = useMotionValue<number>(0)
  const [changed, setChanged] = useState(false)
  const reduced = useReducedMotion()
  const inView = useInView(box, { amount: 0.3 })
  const mask = useTransform(position, maskAt)
  const beam = useTransform(position, beamAt)
  const glow = useTransform(position, (value) => (reduced ? 0 : glowAt(value)))
  // The photo arriving settles from slightly closer.
  const beforeScale = useTransform(position, (value) => (value > SWEEP ? 1 + HOME.diagonal.zoom * (1 - progressAt(value)) : 1))
  const afterScale = useTransform(position, (value) => (value <= SWEEP && !reduced ? 1 + HOME.diagonal.zoom * (1 - progressAt(value)) : 1))

  useMotionValueEvent(position, "change", (value) => {
    setChanged(value >= SWEEP / 2 && value < SWEEP * 1.5)
  })

  useEffect(() => {
    if (reduced) {
      position.set(HOME.diagonal.still)

      return
    }

    if (!inView) {
      return
    }

    position.set(0)
    const playing = animate(position, HOME.diagonal.keyframes, { duration: HOME.diagonal.seconds, times: HOME.diagonal.times, ease: [0.65, 0, 0.35, 1], repeat: Infinity })

    return () => playing.stop()
  }, [inView, reduced, position])

  return (
    <div ref={box} data-diagonal-reveal className={`relative isolate overflow-hidden select-none ${className ?? ""}`}>
      <motion.div className="absolute inset-0" style={{ scale: beforeScale }}>{before}</motion.div>
      <motion.div className="absolute inset-0" style={{ maskImage: mask, WebkitMaskImage: mask, scale: afterScale }} data-diagonal-after>
        {after}
      </motion.div>
      <motion.div className="pointer-events-none absolute inset-0 " style={{ backgroundImage: beam, opacity: glow }} aria-hidden />
      <AnimatePresence initial={false} mode="wait">
        <motion.span key={String(changed)} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
          className={`pointer-events-none absolute top-3 right-3 rounded-full bg-background/95 px-2.5 py-1 text-xs font-medium shadow-soft backdrop-blur ${changed ? "text-primary" : "text-foreground"}`}>
          {reduced ? `${afterLabel} / ${beforeLabel}` : changed ? afterLabel : beforeLabel}
        </motion.span>
      </AnimatePresence>
    </div>
  )
}
