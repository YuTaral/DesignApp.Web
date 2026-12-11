import { useEffect, useState } from "react"

/**
 * Whether the window is scrolled more than `distance` px from its top.
 * @param distance - The scroll position (px) after which it answers true.
 */
export function useScrolledPast(distance: number) {
  const [past, setPast] = useState(false)

  useEffect(() => {
    const update = () => setPast(window.scrollY > distance)

    update()
    window.addEventListener("scroll", update, { passive: true })

    return () => window.removeEventListener("scroll", update)
  }, [distance])

  return past
}
