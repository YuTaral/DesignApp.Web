import { useEffect, useRef, useState } from "react"
import { PauseIcon, PlayIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HOWTO } from "@/lib/constants"
import { getLanguage, t } from "@/lib/i18n"
import { cn } from "cn"
import { HOWTO_FRAMES } from "./howto-frames"
import type { HowToTarget } from "./howto-types"

/** What the walkthrough is doing in the current frame: showing it, moving the cursor to the next click, or clicking. */
type Phase = "show" | "move" | "click"

/**
 * An animated walkthrough of one action, made of real screenshots of the app: a cursor glides to what to click, a ring
 * marks it, the click ripples, and the next screen fades in. It loops while it is on screen; the dots jump to a step and
 * the button pauses it. With reduced motion it starts paused, showing one step at a time under the dots.
 * @param props.story - The walkthrough's name (a key of the frames).
 * @param props.captions - One line per step, shown under the picture.
 */
export function HowToPlayer({ story, captions }: { story: string; captions: string[] }) {
  const language = getLanguage()
  const frames = HOWTO_FRAMES[language]?.[story] ?? HOWTO_FRAMES.en[story] ?? []
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>("show")
  const [at, setAt] = useState<HowToTarget | null>(null)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  const box = useRef<HTMLDivElement>(null)
  const frame = frames[index]
  const playing = visible && !paused && frames.length > 0

  useEffect(() => {
    const element = box.current

    if (!element) {
      return
    }

    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 })

    watcher.observe(element)

    return () => watcher.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || !frame) {
      return
    }

    const last = index === frames.length - 1
    const next = () => {
      setIndex(last ? 0 : index + 1)
      setPhase("show")
    }
    let timer: number

    if (phase === "show") {
      timer = window.setTimeout(() => {
        if (frame.target) {
          setAt(frame.target)
          setPhase("move")
        } else {
          setAt(null)
          timer = window.setTimeout(next, HOWTO.holdMs)
        }
      }, HOWTO.showMs)
    } else if (phase === "move") {
      timer = window.setTimeout(() => setPhase("click"), HOWTO.moveMs)
    } else {
      timer = window.setTimeout(next, HOWTO.clickMs)
    }

    return () => window.clearTimeout(timer)
  }, [playing, phase, index, frame, frames.length])

  if (frames.length === 0) {
    return null
  }

  const jump = (to: number) => {
    setIndex(to)
    setPhase("show")
    setAt(null)
  }
  const cursor = at ?? HOWTO.cursorStart

  return (
    <figure className="space-y-3" data-howto={story} data-howto-index={index} data-howto-playing={playing}>
      <div ref={box} className="relative aspect-[1100/680] overflow-hidden rounded-2xl border bg-card shadow-soft">
        {frames.map(({ file }, number) => (
          <picture key={file}>
            {(["light", "dark"] as const).map((theme) => (
              <img
                key={theme}
                src={`/howto/${language}-${theme}/${file}`}
                alt={number === index ? (captions[number] ?? "") : ""}
                loading="lazy"
                draggable={false}
                className={cn(
                  "absolute inset-0 size-full object-cover transition-opacity duration-500",
                  theme === "dark" ? "hidden dark:block" : "dark:hidden",
                  number === index ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </picture>
        ))}
        {at && (
          <span
            aria-hidden
            className={cn("pointer-events-none absolute rounded-xl ring-2 ring-primary transition-opacity duration-300", phase === "show" ? "opacity-0" : "opacity-100 motion-safe:animate-pulse")}
            style={{ left: `${(at.x - at.w / 2) * 100}%`, top: `${(at.y - at.h / 2) * 100}%`, width: `${at.w * 100}%`, height: `${at.h * 100}%` }}
          />
        )}
        <span
          aria-hidden
          className={cn("pointer-events-none absolute transition-[left,top,opacity] ease-in-out", playing ? "opacity-100" : "opacity-0")}
          style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%`, transitionDuration: `${HOWTO.moveMs - 100}ms` }}
        >
          {phase === "click" && <span key={index} className="howto-ripple absolute -top-4 -left-4 size-8 rounded-full bg-primary/40" />}
          <svg viewBox="0 0 24 24" className={cn("relative size-7 -translate-x-0.5 -translate-y-0.5 drop-shadow-md transition-transform duration-150", phase === "click" && "scale-90")}>
            <path d="M4 2l15 9.5-6.4 1.4 3.6 6.9-2.9 1.5-3.6-6.9L5 18.2z" fill="white" stroke="#1c1917" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <figcaption className="flex items-start gap-3">
        <Button type="button" variant="outline" size="icon" className="shrink-0 rounded-full" aria-label={t(paused ? "howto.play" : "howto.pause")} onClick={() => setPaused(!paused)} data-howto-toggle>
          {paused ? <PlayIcon /> : <PauseIcon />}
        </Button>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="min-h-12 text-sm text-pretty text-foreground/90" aria-live="off">
            <span className="mr-1.5 font-semibold text-primary">{index + 1}.</span>
            {captions[index]}
          </p>
          <div className="flex gap-1.5" role="group" aria-label={t("howto.steps")}>
            {frames.map(({ file }, number) => (
              <button
                key={file}
                type="button"
                aria-label={t("howto.step", { n: number + 1 })}
                aria-current={number === index}
                onClick={() => jump(number)}
                className={cn("h-1.5 rounded-full transition-all", number === index ? "w-8 bg-primary" : "w-4 bg-muted-foreground/30 hover:bg-muted-foreground/60")}
              />
            ))}
          </div>
        </div>
      </figcaption>
    </figure>
  )
}
