import { useEffect, useState, type ReactNode } from "react"

import { LoaderCard } from "@/components/loader-card"

/**
 * Shows a loader for one painted frame, then mounts its children. A heavy child (a 3D scene builds its renderer and
 * models while it mounts, before the browser paints) would otherwise leave the old screen standing, looking frozen,
 * until it was done; this way the click shows an answer at once. Give it a `key` to show the loader again.
 * @param props.label - What is being waited for, for the loader.
 * @param props.children - What to mount once the loader has been painted.
 */
export function PaintFirst({ label, children }: { label: string; children: ReactNode }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setReady(true))
    })

    return () => cancelAnimationFrame(frame)
  }, [])

  if (!ready) {
    return (
      <div className="absolute inset-0 grid place-items-center" data-paint-first>
        <LoaderCard label={label} />
      </div>
    )
  }

  return <>{children}</>
}
