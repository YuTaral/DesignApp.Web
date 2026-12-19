import { useMemo, useState } from "react"

import { PlanScenePicture } from "@/features/builder/views/plan-scene-picture"
import type { Plan } from "@/features/builder/types"
import { FLOOR_STYLES, FLOOR_TYPE, FLOOR_TYPE_NAMES, type FloorStyle, type FloorType } from "@/lib/constants"
import sample from "./sample-room.json"
import { t } from "@/lib/i18n"

/** The color styles offered and their names. */
const STYLES = [
  { style: "warm", name: "floors.styleWarm" },
  { style: "light", name: "floors.styleLight" },
  { style: "sage", name: "floors.styleSage" },
  { style: "dark", name: "floors.styleDark" },
] as const satisfies readonly { style: FloorStyle; name: string }[]

/** The floors offered: wood, tiles and stone. */
const FLOORS: readonly FloorType[] = [FLOOR_TYPE.Parquet, FLOOR_TYPE.Wood, FLOOR_TYPE.Tiles, FLOOR_TYPE.Stone]

/**
 * A living room in real 3D whose walls and floor change as the visitor picks a color style and a floor, to show what
 * the builder's choices do. Loaded after the page, as it brings the 3D engine.
 */
export default function StylePicker() {
  const [style, setStyle] = useState<FloorStyle>("sage")
  const [floor, setFloor] = useState<FloorType>(FLOOR_TYPE.Parquet)
  const colors = FLOOR_STYLES[style]
  const plan = useMemo(() => ({ ...(sample as unknown as Plan), wallColor: colors.wall, floorColor: floor === FLOOR_TYPE.Tiles ? colors.tiles : colors.floor, floorType: floor }), [colors, floor])

  return (
    <section aria-labelledby="style-heading" className="grid items-center gap-6 lg:grid-cols-[3fr_2fr] lg:gap-10" data-style-picker>
      <div className="order-2 lg:order-1">
        <PlanScenePicture plan={plan} />
      </div>
      <div className="order-1 space-y-5 text-center lg:order-2 lg:text-left">
        <div className="space-y-2">
          <h2 id="style-heading" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {t("home.styleTitle")}
          </h2>
          <p className="text-pretty text-muted-foreground">{t("home.styleText")}</p>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{t("home.colorStyle")}</p>
          <div role="radiogroup" aria-label={t("home.colorStyle")} className="flex flex-wrap justify-center gap-2 lg:justify-start">
            {STYLES.map(({ style: option, name }) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={style === option}
                data-style-choice={option}
                onClick={() => setStyle(option)}
                className="inline-flex items-center gap-2 rounded-full border bg-card py-1.5 pr-3 pl-2 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:border-primary aria-checked:bg-accent aria-checked:text-accent-foreground"
              >
                <span className="flex -space-x-1.5" aria-hidden>
                  {[FLOOR_STYLES[option].wall, FLOOR_STYLES[option].floor, FLOOR_STYLES[option].tiles].map((color) => (
                    <span key={color} className="size-5 rounded-full border border-background" style={{ backgroundColor: color }} />
                  ))}
                </span>
                {t(name)}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">{t("home.floorType")}</p>
          <div role="radiogroup" aria-label={t("home.floorType")} className="flex flex-wrap justify-center gap-2 lg:justify-start">
            {FLOORS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={floor === option}
                data-floor-choice={option}
                onClick={() => setFloor(option)}
                className="rounded-full border bg-card px-3 py-1.5 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-checked:border-primary aria-checked:bg-accent aria-checked:text-accent-foreground"
              >
                {FLOOR_TYPE_NAMES[option]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
