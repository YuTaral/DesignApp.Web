import { useEffect, useRef, useState } from "react"

import { useBuilderStore } from "../room/builder-store"
import type { CatalogObject } from "../types"

/**
 * The picture at the left of an object's row: its photo when it has one, else the object in 3D, drawn once the row is
 * on screen. Until then, and where the browser can't draw in 3D, its color.
 * @param props.object - The catalog object.
 */
export function ObjectThumbnail({ object }: { object: CatalogObject }) {
  const plan = useBuilderStore((state) => state.plan)
  const frame = useRef<HTMLSpanElement>(null)
  const [picture, setPicture] = useState<string | null>(object.image ?? null)
  const wanted = !picture && plan !== null

  useEffect(() => {
    const box = frame.current

    if (!box || !wanted) {
      return
    }

    const gone = new AbortController()
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) {
        return
      }

      seen.disconnect()
      void import("../scene/object-thumbnails").then(async ({ objectThumbnail }) => {
        const current = useBuilderStore.getState().plan
        const drawn = current && !gone.signal.aborted ? await objectThumbnail(object, current) : null

        if (drawn && !gone.signal.aborted) {
          setPicture(drawn)
        }
      })
    })

    seen.observe(box)

    return () => {
      gone.abort()
      seen.disconnect()
    }
  }, [object, wanted])

  return (
    <span
      ref={frame}
      className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-foreground/10 bg-gradient-to-b from-[#eeece8] to-[#ddd9d2] dark:from-[#46413c] dark:to-[#2a2724]"
      data-object-thumbnail={picture ? "ready" : "waiting"}
      aria-hidden
    >
      {picture ? (
        <img src={picture} alt="" className="size-full object-cover" loading="lazy" draggable={false} />
      ) : (
        <span className="size-5 rounded-md border border-foreground/20 shadow-soft" style={{ backgroundColor: object.color }} />
      )}
    </span>
  )
}
