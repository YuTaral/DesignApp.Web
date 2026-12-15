import { useId, useState, type ReactNode } from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usePalettes } from "@/features/paints/api"
import { closestPaint } from "@/features/paints/paint-math"
import { PaintPicker } from "@/features/paints/paint-picker"
import { MESSAGES } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"

/**
 * A number field that takes the value once it is a number in range; until then the typing stays as typed, and leaving
 * the field shows the value in use again.
 * @param props.label - Its label.
 * @param props.value - The value in use, or null when the selected items have different values.
 * @param props.min - The lowest value taken.
 * @param props.max - The highest value taken.
 * @param props.step - The arrows' step.
 * @param props.onCommit - Takes a new value.
 */
export function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  onCommit,
}: {
  label: string
  value: number | null
  min: number
  max: number
  step?: number
  onCommit: (value: number) => void
}) {
  // What is being typed; null while the field isn't being typed in, so it shows the value in use.
  const [text, setText] = useState<string | null>(null)
  const display = value === null ? "" : String(value)

  return (
    <label className="grid gap-1 text-xs text-muted-foreground">
      {label}
      <Input
        type="number"
        inputMode="decimal"
        className="h-8"
        value={text ?? display}
        placeholder={value === null ? t("builder.fieldMixed") : undefined}
        min={min}
        max={max}
        step={step}
        aria-label={label}
        onFocus={() => setText(display)}
        onBlur={() => setText(null)}
        onChange={(event) => {
          setText(event.target.value)
          const number = Number(event.target.value)

          if (event.target.value !== "" && number >= min && number <= max) {
            onCommit(number)
          }
        }}
      />
    </label>
  )
}

/**
 * A search box with a magnifier, and a button that clears it while something is typed (Firefox draws none of its own,
 * and a word left in it quietly empties the lists it filters).
 * @param props.value - What is typed.
 * @param props.onChange - Takes what is typed.
 * @param props.label - What it searches, for screen readers.
 * @param props.placeholder - The hint shown while it is empty.
 * @param props.attribute - The data attribute it carries (`data-<attribute>`), for tests.
 */
export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  attribute,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder: string
  attribute: string
}) {
  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        className="pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
        onChange={(event) => onChange(event.target.value)}
        {...{ [`data-${attribute}`]: true }}
      />
      {value && (
        <button
          type="button"
          aria-label={t("builder.clearTheSearch")}
          title={t("builder.clearTheSearch")}
          onClick={() => onChange("")}
          className="absolute inset-y-0 right-1.5 my-auto grid size-6 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          data-search-clear
        >
          <XIcon className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  )
}

/**
 * A color: swatches, the RAL paints and any color. On the RAL tab the color in use shows its paint, or the closest one
 * with a button to take it.
 * @param props.label - What it colors.
 * @param props.value - The color in use.
 * @param props.colors - The swatches.
 * @param props.onPick - Takes a color.
 * @param props.compact - Reduce the swatch side by 30% in the add dialog.
 * @param props.swatch - Draws a swatch in a color (a floor's pattern, say); a plain square of it when missing.
 */
export function ColorChoice({
  label,
  value,
  colors,
  onPick,
  swatch,
  compact = false,
  mixed = false,
}: {
  label: string
  value: string
  colors: readonly string[]
  onPick: (color: string) => void
  compact?: boolean
  /** The selected items have different colors. `value` opens the native color picker at a useful starting color. */
  mixed?: boolean
  swatch?: (color: string) => ReactNode
}) {
  const id = useId()
  const [tab, setTab] = useState<ColorTab>("swatches")
  const palettes = usePalettes()
  const paints = palettes.data?.flatMap((palette) => palette.paints) ?? []
  const exact = mixed ? undefined : paints.find((paint) => paint.color.toUpperCase() === value.toUpperCase())
  const closest = mixed ? undefined : exact ?? closestPaint(value, paints)

  return (
    <div className="space-y-2">
      <div className={cn("flex items-center justify-between gap-2 text-sm", compact && "flex-wrap")}>
        <span className="font-medium">{label}</span>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label={t("builder.swatchesOrRal", { label })} className="flex rounded-md border bg-muted/40 p-0.5 text-xs">
            {COLOR_TABS.map(([key, name]) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`${id}-tab-${key}`}
                aria-selected={tab === key}
                aria-controls={`${id}-panel-${key}`}
                onClick={() => setTab(key)}
                className={cn(
                  "rounded px-1.5 py-0.5 font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  tab === key ? "bg-card shadow-soft" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t(name)}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono">{mixed ? t("builder.mixed") : value}</span>
            <span className="relative size-6 overflow-hidden rounded-md border" style={{ backgroundColor: value }}>
              <input
                type="color"
                value={value.toLowerCase()}
                aria-label={t("builder.anyColor", { label: label.toLowerCase() })}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                onChange={(event) => onPick(event.target.value.toUpperCase())}
              />
            </span>
          </label>
        </div>
      </div>
      {tab === "swatches" ? (
        <div role="tabpanel" id={`${id}-panel-swatches`} aria-labelledby={`${id}-tab-swatches`}>
          <div role="radiogroup" aria-label={t("builder.labelColor", { label })} className={cn("grid grid-cols-8 gap-1.5", compact && "w-[calc(70%+0.7875rem)]")}>
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                role="radio"
                aria-checked={!mixed && value.toUpperCase() === color.toUpperCase()}
                aria-label={t("builder.colorValue", { color })}
                onClick={() => onPick(color)}
                className={cn(
                  "aspect-square overflow-hidden rounded-md border shadow-soft outline-none transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50",
                  !mixed && value.toUpperCase() === color.toUpperCase() && "ring-2 ring-primary ring-offset-2 ring-offset-card"
                )}
                style={{ backgroundColor: color }}
              >
                {swatch?.(color)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div role="tabpanel" id={`${id}-panel-ral`} aria-labelledby={`${id}-tab-ral`} className="space-y-2">
          {palettes.isError && <p className="text-sm text-destructive">{MESSAGES.palettesLoadFailed}</p>}
          {closest && (
            <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-1.5 text-xs" data-closest-paint>
              <span className="size-5 shrink-0 rounded border" style={{ backgroundColor: closest.color }} aria-hidden />
              <span className="min-w-0 flex-1 truncate">
                {exact ? "" : t("builder.closest") + " "}
                <span className="font-medium">{closest.code}</span> <span className="text-muted-foreground">{closest.name}</span>
              </span>
              {!exact && (
                <Button size="xs" variant="outline" onClick={() => onPick(closest.color)}>
                  {t("builder.useIt")}
                </Button>
              )}
            </div>
          )}
          <PaintPicker paints={paints} label={label} selected={exact?.ref} onPick={(paint) => onPick(paint.color)} />
        </div>
      )}
    </div>
  )
}

/** The two ways ColorChoice offers to pick a color. */
type ColorTab = "swatches" | "ral"

/** ColorChoice's tabs and their names. */
const COLOR_TABS: readonly (readonly [ColorTab, MessageKey])[] = [
  ["swatches", "builder.swatches"],
  ["ral", "builder.ral"],
]
