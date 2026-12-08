import { useEffect, useState } from "react"

import { STORAGE_KEYS, TIMINGS } from "@/lib/constants"

/** When each email last asked for a reset, as this tab remembers it. */
function readSent(): Record<string, number> {
  return JSON.parse(sessionStorage.getItem(STORAGE_KEYS.resetSent) ?? "{}") as Record<string, number>
}

/**
 * The wait before an email can ask for another reset link. It survives a reload and leaving the page; the API enforces
 * the same wait.
 * @param email - The address typed or sent to.
 * @returns The seconds left (0 when it may ask), and `start` to call once a request succeeded.
 */
export function useResetCooldown(email: string) {
  const [sent, setSent] = useState(readSent)
  const [now, setNow] = useState(() => Date.now())
  const key = email.trim().toLowerCase()
  const left = Math.ceil(Math.min(Math.max((sent[key] ?? 0) + TIMINGS.resetCooldownMs - now, 0), TIMINGS.resetCooldownMs) / 1000)

  const start = () => {
    const time = Date.now()
    const next = { ...readSent(), [key]: time }

    sessionStorage.setItem(STORAGE_KEYS.resetSent, JSON.stringify(next))
    setSent(next)
    setNow(time)
  }

  useEffect(() => {
    if (left === 0) {
      return
    }

    const timer = setTimeout(() => setNow(Date.now()), 1000)

    return () => clearTimeout(timer)
  }, [left, now])

  return { left, start }
}
