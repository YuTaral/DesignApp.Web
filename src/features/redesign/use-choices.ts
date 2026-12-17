import { useState } from "react"

import { PHOTO_STYLE, ROOM_TYPE, STORAGE_KEYS } from "@/lib/constants"
import { choicesFrom, type RedesignChoices, type RedesignPrefill } from "./choices"

/**
 * The choices kept for a room in this tab, if any that still make sense.
 * @param key - The room's storage key.
 */
function kept(key: string): RedesignChoices | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null") as Partial<RedesignChoices> | null

    if (!value || typeof value.words !== "string") {
      return null
    }

    const colors = value.palette?.colors
    const palette = value.palette && typeof value.palette.name === "string" && Array.isArray(colors) && colors.length === 4
      && colors.every((color) => typeof color === "string") ? value.palette : null

    return {
      roomType: Object.values(ROOM_TYPE).find((type) => type === value.roomType) ?? null,
      style: Object.values(PHOTO_STYLE).find((style) => style === value.style) ?? null,
      palette,
      words: value.words,
    }
  } catch {
    return null
  }
}

/**
 * The choices for a room's next redesign. They are kept for the tab, so signing in or up on the way to saving (or a
 * reload) comes back to them.
 * @param roomId - The room.
 * @param prefill - What to start with when nothing is kept yet.
 * @returns The choices and their setter.
 */
export function useChoices(roomId: string, prefill: RedesignPrefill) {
  const key = `${STORAGE_KEYS.redesignChoices}${roomId}`
  const [choices, setChoices] = useState(() => kept(key) ?? choicesFrom(prefill))

  const change = (next: RedesignChoices) => {
    setChoices(next)

    try {
      sessionStorage.setItem(key, JSON.stringify(next))
    } catch {
      // No storage: the choices last until the page is left.
    }
  }

  return [choices, change] as const
}
