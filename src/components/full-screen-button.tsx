import { useEffect, useState, type RefObject } from "react"
import { MaximizeIcon, MinimizeIcon } from "lucide-react"

import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { t } from "@/lib/i18n"

/**
 * A button that shows one element full screen and back (Escape also leaves). Hidden where the browser has no full screen.
 * @param props.target - The element to show full screen; it fills the screen on its own.
 * @param props.className - Placement.
 */
export function FullScreenButton({ target, className }: { target: RefObject<HTMLElement | null>; className?: string }) {
  const [on, setOn] = useState(false)

  useEffect(() => {
    const sync = () => setOn(document.fullscreenElement !== null && document.fullscreenElement === target.current)

    document.addEventListener("fullscreenchange", sync)

    return () => document.removeEventListener("fullscreenchange", sync)
  }, [target])

  if (!document.fullscreenEnabled) {
    return null
  }

  const label = on ? t("builder.exitFullScreen") : t("builder.fullScreen")

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn("size-10 shrink-0 rounded-full", className)}
      aria-label={label}
      title={label}
      aria-pressed={on}
      data-full-screen
      onClick={() => {
        if (document.fullscreenElement) {
          void document.exitFullscreen()
        } else {
          void target.current?.requestFullscreen()
        }
      }}
    >
      {on ? <MinimizeIcon /> : <MaximizeIcon />}
    </Button>
  )
}
