import { useState } from "react"
import { BedDoubleIcon, BuildingIcon, ChevronDownIcon, HomeIcon, LayoutGridIcon, SofaIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ColorChoice } from "@/features/builder/inspector/fields"
import { BUILDER, FLOOR_HOMES, FLOOR_STYLES, LIMITS, ROOM_TYPE_NAMES, FLOOR_LAYOUTS, type FloorColors, type FloorHome, type FloorLayout, type FloorStyle } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"
import { cn } from "cn"

/** The homes a floor can start with, with their icon and texts. */
const HOMES = [
  { home: "oneBed", icon: BedDoubleIcon, name: "floors.homeOneBed" },
  { home: "studio", icon: SofaIcon, name: "floors.homeStudio" },
  { home: "twoBed", icon: HomeIcon, name: "floors.homeTwoBed" },
  { home: "family", icon: BuildingIcon, name: "floors.homeFamily" },
  { home: "empty", icon: LayoutGridIcon, name: "floors.homeEmpty" },
] as const satisfies readonly { home: FloorHome; icon: unknown; name: MessageKey }[]

/** The starting layouts' names and texts. */
const LAYOUT_TEXTS = {
  furnished: { name: "builder.layoutSuggested", text: "floors.furnishedText" },
  shell: { name: "floors.layoutShell", text: "floors.layoutShellText" },
  empty: { name: "builder.layoutEmpty", text: "floors.unfurnishedText" },
} as const satisfies Record<FloorLayout, { name: MessageKey; text: MessageKey }>

/** The color styles, with their names. */
const STYLES = [
  { style: "warm", name: "floors.styleWarm" },
  { style: "light", name: "floors.styleLight" },
  { style: "sage", name: "floors.styleSage" },
  { style: "dark", name: "floors.styleDark" },
] as const satisfies readonly { style: FloorStyle; name: MessageKey }[]

/**
 * Asks how a new floor starts: its name, a home (which rooms it gets, or none), one color style for all of them and
 * whether the rooms start furnished, as the room builder asks for one room.
 * @param props.open - Whether it is shown.
 * @param props.onOpenChange - Shows or hides it.
 * @param props.defaultName - The name to start from.
 * @param props.home - The home chosen first; a one-bedroom apartment when missing.
 * @param props.busy - Whether the floor is being made.
 * @param props.onCreate - Takes the choices.
 */
export function NewFloorDialog({
  open,
  onOpenChange,
  defaultName,
  home,
  busy,
  onCreate,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultName: string
  home?: FloorHome
  busy: boolean
  onCreate: (choices: { name: string; home: FloorHome; colors: FloorColors; layout: FloorLayout }) => void
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto scroll-pb-20 sm:max-w-2xl" data-new-floor-dialog>
        {open && <NewFloorForm defaultName={defaultName} startHome={home} busy={busy} onCreate={onCreate} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

/** The fields and buttons of {@link NewFloorDialog}. */
function NewFloorForm({ defaultName, startHome, busy, onCreate, onCancel }: { defaultName: string; startHome?: FloorHome; busy: boolean; onCreate: (choices: { name: string; home: FloorHome; colors: FloorColors; layout: FloorLayout }) => void; onCancel: () => void }) {
  const [name, setName] = useState(defaultName)
  const [home, setHome] = useState<FloorHome>(startHome ?? "oneBed")
  const [colors, setColors] = useState<FloorColors>(FLOOR_STYLES.warm)
  // The style whose colors are the ones set, if any: changing a color by hand leaves none chosen.
  const style = STYLES.find(({ style: option }) => (Object.keys(colors) as (keyof FloorColors)[]).every((key) => colors[key] === FLOOR_STYLES[option][key]))?.style
  const [layout, setLayout] = useState<FloorLayout>("furnished")
  const [custom, setCustom] = useState(false)
  const rooms = FLOOR_HOMES[home]

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        onCreate({ name: name.trim() || defaultName, home, colors, layout })
      }}
    >
      <DialogHeader>
        <DialogTitle>{t("floors.newFloor")}</DialogTitle>
        <DialogDescription>{t("floors.newFloorText")}</DialogDescription>
      </DialogHeader>
      <label className="block space-y-1.5 text-sm font-medium">
        {t("photos.floorName")}
        <Input value={name} maxLength={LIMITS.floor.name} onChange={(event) => setName(event.target.value)} data-new-floor-name />
      </label>
      <div className="space-y-2">
        <p className="text-sm font-medium">{t("floors.home")}</p>
        <div role="radiogroup" aria-label={t("floors.home")} className="grid gap-2 sm:grid-cols-2">
          {HOMES.map(({ home: option, icon: Icon, name: label }) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={home === option}
              onClick={() => setHome(option)}
              data-floor-home={option}
              className={cn("flex items-center gap-3 rounded-xl border bg-card p-3 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", home === option ? "border-primary bg-accent/50" : "hover:bg-muted/50")}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                <Icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block font-medium">{t(label)}</span>
                <span className="block text-xs text-muted-foreground">{option === "empty" ? t("floors.homeEmptyText") : t("floors.roomsCount", { count: FLOOR_HOMES[option].length })}</span>
              </span>
            </button>
          ))}
        </div>
        {rooms.length > 0 && <p className="text-xs text-pretty text-muted-foreground" data-floor-rooms>{[...new Set(rooms)].map((type) => ROOM_TYPE_NAMES[type]).join(" · ")}</p>}
      </div>
      {rooms.length > 0 && (
        <>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("floors.colors")}</p>
            <div role="radiogroup" aria-label={t("floors.colors")} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STYLES.map(({ style: option, name: label }) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={style === option}
                  onClick={() => setColors({ ...FLOOR_STYLES[option] })}
                  data-floor-style={option}
                  className={cn("space-y-1.5 rounded-xl border bg-card p-2 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", style === option ? "border-primary bg-accent/50" : "hover:bg-muted/50")}
                >
                  <span className="flex h-6 overflow-hidden rounded-md border">
                    {[FLOOR_STYLES[option].wall, FLOOR_STYLES[option].floor, FLOOR_STYLES[option].tiles].map((color) => (
                      <span key={color} className="flex-1" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span className="block px-0.5 font-medium">{t(label)}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-expanded={custom}
              aria-controls="floor-colors"
              onClick={() => setCustom(!custom)}
              data-floor-colors-toggle
              className="flex items-center gap-1.5 rounded-md text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ChevronDownIcon className={cn("size-4 transition-transform", custom && "rotate-180")} aria-hidden />
              {t(custom ? "floors.hideColors" : "floors.customizeColors")}
            </button>
            {custom && (
            <div id="floor-colors" className="space-y-4 rounded-xl border bg-card p-3 motion-safe:animate-in motion-safe:fade-in" data-floor-colors>
              <ColorChoice label={t("builder.walls")} value={colors.wall} colors={BUILDER.wallColors} onPick={(wall) => setColors({ ...colors, wall })} compact />
              <ColorChoice label={t("floors.floorColor")} value={colors.floor} colors={BUILDER.floorColors.Parquet} onPick={(floor) => setColors({ ...colors, floor })} compact />
              <ColorChoice label={t("floors.tilesColor")} value={colors.tiles} colors={BUILDER.floorColors.Tiles} onPick={(tiles) => setColors({ ...colors, tiles })} compact />
            </div>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("builder.startingLayout")}</p>
            <div role="radiogroup" aria-label={t("builder.startingLayout")} className="grid gap-2 sm:grid-cols-3">
              {FLOOR_LAYOUTS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={layout === option}
                  onClick={() => setLayout(option)}
                  data-floor-layout={option}
                  className={cn("rounded-xl border bg-card p-3 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", layout === option ? "border-primary bg-accent/50" : "hover:bg-muted/50")}
                >
                  <span className="block font-medium">{t(LAYOUT_TEXTS[option].name)}</span>
                  <span className="block text-xs text-muted-foreground">{t(LAYOUT_TEXTS[option].text)}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel} data-new-floor-cancel>
          {t("builder.cancel")}
        </Button>
        <Button type="submit" once disabled={busy} data-new-floor-create>
          {busy ? t("floors.creating") : t("floors.createFloor")}
        </Button>
      </DialogFooter>
    </form>
  )
}
