import type { ReactNode } from "react"
import { BACKSPLASH, BACKSPLASH_NAMES, BUILDER, WORKTOP, WORKTOP_SPOT, type Backsplash, type TilePattern } from "@/lib/constants"
import type { CatalogObject, Worktop } from "../types"
import { ChoiceChips } from "./choice-chips"
import { ColorChoice } from "./fields"
import { naturalColor } from "../room/materials"
import { PanelSection } from "./panel-section"
import { TileShapeChoice } from "./tile-shape-choice"
import { t, tn } from "@/lib/i18n"
import { lazyList } from "@/lib/i18n"

/** The backsplashes as chips. */
const BACKSPLASH_CHIPS = lazyList(() => Object.values(BACKSPLASH).map((kind) => ({ value: kind, name: BACKSPLASH_NAMES[kind] })))

/**
 * A kitchen unit's worktop, apart from the unit's own color: what it is made of (or none), its color, and, along a
 * wall, the backsplash behind it (an island has none), with its own color for tiles or glass. Shown only for the
 * catalog's kitchen units (base cabinets, a sink unit, a dishwasher, an island).
 * @param props.worktop - The draft's worktop, if any.
 * @param props.known - The catalog's intended worktop placement.
 * @param props.tileDefault - The room's tile shape and layout when the backsplash inherits it.
 * @param props.backsplashHeight - Fitted kitchens group backsplash choices above the collapsible worktop.
 * @param props.onChange - Updates the draft.
 */
export function WorktopFields({ worktop, known, tileDefault, backsplashHeight, onChange }: {
  worktop: Worktop | null
  known: CatalogObject["worktop"]
  tileDefault: TilePattern
  backsplashHeight?: ReactNode
  onChange: (value: Worktop | null) => void
}) {
  // A renamed unit with a worktop can still edit it.

  const spot = known ?? (worktop ? (worktop.backsplash === BACKSPLASH.None ? WORKTOP_SPOT.Island : WORKTOP_SPOT.Wall) : null)
  // A material typed elsewhere is still shown, as picked.
  const materials = [...new Set([...WORKTOP.materials, ...(worktop ? [worktop.material] : [])])]
  const chips = [{ value: BUILDER.none, name: t("builder.none") }, ...materials.map((material) => ({ value: material, name: tn(material) }))]
  const ownColor = worktop?.backsplash === BACKSPLASH.Tiles || worktop?.backsplash === BACKSPLASH.Glass
  const pickBacksplash = (value: string) => {
    const backsplash = value as Backsplash
    const own = backsplash === BACKSPLASH.Tiles || backsplash === BACKSPLASH.Glass
    // Tiles or glass in the worktop's own color would look like the worktop: they start in a color of their own.
    const backsplashColor = own && worktop!.backsplashColor === worktop!.color ? WORKTOP.ownStart : worktop!.backsplashColor

    onChange({ ...worktop!, backsplash, backsplashColor })
  }
  const pickMaterial = (material: string) => {
    if (material === BUILDER.none) {
      onChange(null)

      return
    }

    // A material with a natural color (walnut, marble) gives the worktop that color.
    const color = naturalColor(material)
    const start = { ...WORKTOP.start, backsplash: spot === WORKTOP_SPOT.Island ? BACKSPLASH.None : WORKTOP.start.backsplash }

    onChange({ ...(worktop ?? start), material, ...(color ? { color } : {}) })
  }

  if (!spot) {
    return null
  }

  const backsplash = spot === WORKTOP_SPOT.Wall && (
    <>
      {worktop && (
        <ChoiceChips
          label={t("builder.backsplash")}
          chips={BACKSPLASH_CHIPS}
          value={worktop.backsplash}
          onPick={pickBacksplash}
          attribute="backsplash"
        />
      )}
      {backsplashHeight}
      {worktop?.backsplash === BACKSPLASH.Tiles && (
        <TileShapeChoice backsplash label={t("builder.backsplashTileShape")} value={worktop.backsplashTiles} fallback={tileDefault}
          color={worktop.backsplashColor} onPick={(backsplashTiles) => onChange({ ...worktop, backsplashTiles })} />
      )}
      {worktop && ownColor && (
        <ColorChoice
          compact
          label={t("builder.backsplashColor")}
          value={worktop.backsplashColor}
          colors={WORKTOP.backsplashColors}
          onPick={(backsplashColor) => onChange({ ...worktop, backsplashColor })}
        />
      )}
    </>
  )

  return (
    <>
      {backsplashHeight && backsplash}
      <PanelSection name="settings-worktop" title={t("builder.worktop")} summary={worktop ? tn(worktop.material) : t("builder.none").toLowerCase()}>
        <div className="space-y-3" data-worktop-fields>
          <ChoiceChips label={t("builder.material")} chips={chips} value={worktop?.material ?? BUILDER.none} onPick={pickMaterial} attribute="worktop" />
          {worktop && (
            <>
              <ColorChoice compact label={t("builder.color")} value={worktop.color} colors={WORKTOP.colors} onPick={(color) => onChange({ ...worktop, color })} />
              {!backsplashHeight && backsplash}
            </>
          )}
        </div>
      </PanelSection>
    </>
  )
}
