import { useEffect, useEffectEvent, useRef, useState } from "react"

import { useProductSession } from "@/features/products/product-session"
import { BUILDER } from "@/lib/constants"
import type { PlanItem } from "../types"

type Snapshot = { value: PlanItem; chosen: number; pickedModules: number[] }

/** Keep kitchen edits local to this Add/Edit session. Selection and camera gestures never create undo steps. */
export function useKitchenUndo(current: Snapshot, restore: (previous: Snapshot) => void, enabled: boolean) {
  const past = useRef<Snapshot[]>([])
  const typing = useRef<Element | null>(null)
  const [canUndo, setCanUndo] = useState(false)

  const remember = () => {
    const field = document.activeElement

    if (!enabled || (typing.current && typing.current === field)) {
      return
    }

    // One edit per visit to a text/number field, even when intermediate digits are valid.
    typing.current = field?.matches("input[type=number], input[type=text], input:not([type]), textarea") ? field : null
    past.current = [...past.current, current].slice(-BUILDER.undoSteps)
    setCanUndo(true)
  }

  const undo = () => {
    const previous = past.current.pop()

    if (previous) {
      typing.current = null
      restore(previous)
      setCanUndo(past.current.length > 0)
    }
  }

  const undoFromKeyboard = useEffectEvent(undo)

  useEffect(() => {
    if (!enabled) {
      return
    }

    const finish = () => { typing.current = null }
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.code !== "KeyZ"
        || useProductSession.getState().page !== "product" || document.querySelector("[role=dialog]")) {
        return
      }

      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable=true]")) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      undoFromKeyboard()
    }

    document.addEventListener("focusout", finish)
    document.addEventListener("keydown", onKey)

    return () => {
      document.removeEventListener("focusout", finish)
      document.removeEventListener("keydown", onKey)
    }
  }, [enabled])

  return { remember, undo, canUndo }
}
