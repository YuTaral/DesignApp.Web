import { useLayoutEffect, useRef, type ReactNode } from "react"

/** How long (ms) a swapped-in view takes to settle. */
const SWAP_MS = 320

/**
 * Wraps a view that is swapped for another (photos, 3D, 360°): when `swapKey` changes, the new view fades in, rising a
 * little and coming into focus. The first view just shows; with reduced motion nothing animates.
 * @param props.swapKey - What is shown now; a change plays the animation.
 * @param props.className - Classes for the wrapper.
 * @param props.children - The view.
 */
export function SwapIn({ swapKey, className, children }: { swapKey: string; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const last = useRef(swapKey)

  useLayoutEffect(() => {
    const element = box.current
    const before = last.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    last.current = swapKey

    if (!element || before === swapKey || still) {
      return
    }

    const motion = element.animate(
      [
        { opacity: 0, transform: "translateY(10px) scale(0.99)", filter: "blur(4px)" },
        { opacity: 1, transform: "none", filter: "none" },
      ],
      { duration: SWAP_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
    )

    return () => motion.cancel()
  }, [swapKey])

  return (
    <div ref={box} className={className}>
      {children}
    </div>
  )
}
