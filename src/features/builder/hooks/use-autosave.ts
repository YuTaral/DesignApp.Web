import { useEffect, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { BUILDER, MESSAGES, QUERY_KEYS } from "@/lib/constants"
import { errorMessage, isMissing } from "@/lib/api"
import { savePlan } from "../api"
import type { Plan } from "../types"
import { useBuilderStore } from "../room/builder-store"

/**
 * Saves the plan shortly after each change. A failed save is tried again every few seconds until it gets through
 * (the error is shown once); leaving the builder saves what is left at once, and closing the tab first asks while
 * changes aren't saved. A room deleted meanwhile (in another tab, or on another device) can't be saved: that is said
 * once, and its changes are let go, so nothing is tried again and leaving doesn't ask.
 * @param plan - The room as shown.
 * @returns Whether it is saving, whether the last save failed, whether the room was deleted, and `flush`, which saves
 *   now (resolves once saved, or at once for a deleted room).
 */
export function useAutosave(plan: Plan) {
  const queryClient = useQueryClient()
  const { unsaved, saved } = useBuilderStore()
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  // A new number after each failure, so the wait for the next try starts again.
  const [attempt, setAttempt] = useState(0)
  const [gone, setGone] = useState(false)
  const latest = useRef(plan)

  /**
   * Says that the room couldn't be saved, and why.
   * @param error - What went wrong.
   */
  const showFailure = (error: unknown) => {
    toast.error(`${MESSAGES.planSaveFailed} ${errorMessage(error)}`)
  }

  /**
   * Sends the plan as shown now.
   * @param changes - How many changes it holds.
   */
  const send = async (changes: number) => {
    const result = await savePlan(latest.current)

    queryClient.setQueryData(QUERY_KEYS.plan(result.id), result)
    saved(changes)
  }

  /**
   * Lets the changes go when the room was deleted meanwhile, saying so the first time.
   * @param error - Why the save failed.
   * @param changes - How many changes there are.
   * @returns Whether it was deleted.
   */
  const deleted = (error: unknown, changes: number) => {
    if (!isMissing(error)) {
      return false
    }

    if (!gone) {
      toast.error(MESSAGES.planGone, { duration: Infinity })
    }

    setGone(true)
    setFailed(false)
    saved(changes)

    return true
  }

  /** Saves the plan as shown now. */
  const flush = async () => {
    const changes = useBuilderStore.getState().unsaved

    if (changes === 0) {
      return
    }

    if (gone) {
      saved(changes)

      return
    }

    setSaving(true)

    try {
      await send(changes)
      setFailed(false)
    } catch (error) {
      if (deleted(error, changes)) {
        return
      }

      if (!failed) {
        showFailure(error)
      }

      setFailed(true)
      setAttempt((n) => n + 1)
      throw error
    } finally {
      setSaving(false)
    }
  }

  // The plan as shown now, for the saves to send.
  latest.current = plan

  useEffect(() => {
    if (unsaved === 0) {
      return
    }

    const timer = setTimeout(() => void flush().catch(() => {}), failed ? BUILDER.saveRetryMs : BUILDER.autosaveMs)

    return () => clearTimeout(timer)
    // flush reads the latest plan itself; a new change or a failed try restarts the wait.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unsaved, attempt])

  // Leaving the builder sends what isn't saved yet at once; closing or reloading the tab asks first while it isn't.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (useBuilderStore.getState().unsaved > 0) {
        event.preventDefault()
      }
    }

    window.addEventListener("beforeunload", warn)

    return () => {
      const changes = useBuilderStore.getState().unsaved

      window.removeEventListener("beforeunload", warn)

      if (changes > 0) {
        send(changes).catch((error) => {
          // A deleted room's changes have nowhere to go.
          if (!isMissing(error)) {
            showFailure(error)
          }
        })
      }
    }
    // Set up once: everything it reads is read when it runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { saving: !gone && (saving || unsaved > 0), failed, gone, flush }
}
