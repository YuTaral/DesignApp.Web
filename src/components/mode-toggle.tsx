import { Button } from "@/components/ui/button"

/**
 * A pill of two or three buttons that switch a view's mode (the 3D view's Photo and Orbit, a floor's Plan and Orbit).
 * @param props.label - What the buttons choose, for screen readers.
 * @param props.modes - Each mode's id and name.
 * @param props.value - The mode shown.
 * @param props.onPick - Shows another mode.
 * @param props.data - The data attribute each button carries with its mode's id (`camera-mode` gives `data-camera-mode`).
 */
export function ModeToggle<T extends string>({
  label,
  modes,
  value,
  onPick,
  data,
}: {
  label: string
  modes: { id: T; name: string }[]
  value: T
  onPick: (mode: T) => void
  data: string
}) {
  return (
    <div className="mx-auto flex rounded-full border bg-card p-0.5" role="group" aria-label={label}>
      {modes.map((mode) => (
        <Button
          key={mode.id}
          type="button"
          variant={value === mode.id ? "secondary" : "ghost"}
          className="h-10 rounded-full px-4"
          aria-pressed={value === mode.id}
          onClick={() => onPick(mode.id)}
          {...{ [`data-${data}`]: mode.id }}
        >
          {mode.name}
        </Button>
      ))}
    </div>
  )
}
