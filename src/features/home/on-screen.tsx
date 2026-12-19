import { useEffect, useRef, useState, type ReactNode } from "react"

/**
 * Shows its content once it has come near the screen, and keeps it from then on; until then it holds the room the content
 * will take. For heavy parts (the 3D engine) a visitor may never scroll to.
 * @param props.minHeight - The room held meanwhile, as a CSS length.
 * @param props.children - What to show.
 */
export function OnScreen({ minHeight, children }: { minHeight: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const element = box.current

    if (!element || near) {
      return
    }

    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
        }
      },
      { rootMargin: "400px" }
    )

    watcher.observe(element)

    return () => watcher.disconnect()
  }, [near])

  return (
    <div ref={box} style={near ? undefined : { minHeight }}>
      {near ? children : null}
    </div>
  )
}
