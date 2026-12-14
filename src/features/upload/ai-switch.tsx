import { FlaskConicalIcon, SparklesIcon } from "lucide-react"
import { cn } from "cn"

import { useAiAvailability } from "@/features/rooms/api"
import { AI_MODE, type AiMode } from "@/lib/constants"

/** The two choices. */
const MODES: { value: AiMode; title: string; note: string; icon: typeof SparklesIcon }[] = [
  { value: AI_MODE.Fake, title: "Fake AI", note: "Fake AI: free and instant", icon: FlaskConicalIcon },
  { value: AI_MODE.Real, title: "Real AI", note: "Real AI: Claude and FLUX; costs a few cents", icon: SparklesIcon },
]

/**
 * The development switch between the fake and the real AI, in the Generate photo dialog: which AI makes the photos (and,
 * as the app's choice, what new uploads, sample rooms and built rooms use). Shown only when the API allows choosing
 * (never in production).
 * @param props.value - The AI in use.
 * @param props.onChange - Picks the other AI.
 * @param props.variant - "row": in a bordered row with what each AI costs, for a dialog; "bare": just the two buttons.
 * @param props.fakeNote - In a row, what the fake AI gives.
 */
export function AiSwitch({
  value,
  onChange,
  variant = "bare",
  fakeNote = "a sample photo",
}: {
  value: AiMode
  onChange: (mode: AiMode) => void
  variant?: "bare" | "row"
  fakeNote?: string
}) {
  const availability = useAiAvailability().data

  if (!availability?.canChoose) {
    return null
  }

  const group = (
    <div role="radiogroup" aria-label="Which AI the app uses" className="flex shrink-0 rounded-lg border bg-card p-0.5" data-ai-switch>
      {MODES.map(({ value: mode, title, note, icon: Icon }) => {
        const unavailable = mode === AI_MODE.Real && !availability.realAvailable

        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={value === mode}
            aria-label={title}
            disabled={unavailable}
            title={unavailable ? "Add the Anthropic and fal.ai keys to the API's user secrets first." : note}
            onClick={() => onChange(mode)}
            className={cn(
              "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
              value === mode
                ? mode === AI_MODE.Real
                  ? "bg-primary text-primary-foreground"
                  : "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {title}
          </button>
        )
      })}
    </div>
  )

  if (variant === "bare") {
    return group
  }

  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-xl border bg-muted/40 p-3 sm:flex-row sm:items-center" data-ai-row>
      <div className="min-w-0">
        <p className="text-sm font-medium">AI</p>
        <p className="text-xs text-pretty text-muted-foreground">{value === AI_MODE.Real ? "Real AI: Claude and FLUX; costs a few cents." : `Fake AI: free and instant, ${fakeNote}.`}</p>
      </div>
      {group}
    </div>
  )
}
