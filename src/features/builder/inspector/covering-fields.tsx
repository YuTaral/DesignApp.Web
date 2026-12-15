import { BUILDER, COVERING, COVERING_KIND, COVERING_KIND_NAMES, CURTAIN_LENGTH, CURTAIN_LENGTH_NAMES, CURTAIN_STYLE, CURTAIN_STYLE_NAMES, type CoveringKind, type CurtainLength } from "@/lib/constants"
import type { WindowCovering } from "../types"
import { ChoiceChips } from "./choice-chips"
import { isCurtains } from "../room/covering"
import { ColorChoice } from "./fields"
import { t } from "@/lib/i18n"
import { lazyList } from "@/lib/i18n"

/** The window coverings as chips, after "None". */
const KIND_CHIPS = lazyList(() => [
  { value: BUILDER.none, name: t("builder.none") },
  ...Object.values(COVERING_KIND).map((kind) => ({ value: kind, name: COVERING_KIND_NAMES[kind] })),
])

/** The curtain headings as chips. */
const STYLE_CHIPS = lazyList(() => Object.values(CURTAIN_STYLE).map((style) => ({ value: style, name: CURTAIN_STYLE_NAMES[style] })))

/** The curtain lengths as chips. */
const LENGTH_CHIPS = lazyList(() => Object.values(CURTAIN_LENGTH).map((length) => ({ value: length, name: CURTAIN_LENGTH_NAMES[length] })))

/**
 * A window's curtains or blinds: which (or none), what they are made of, how far curtains hang, and their color. A new
 * one starts in a warm white, in its kind's first fabric, to the floor; changing between curtains and blinds keeps the
 * color and takes the new kind's fabric when the old one isn't among them.
 * @param props.covering - The window's covering; null for none.
 * @param props.onChange - Sets it (null for none).
 */
export function CoveringFields({ covering, onChange }: { covering: WindowCovering | null; onChange: (covering: WindowCovering | null) => void }) {
  const fabrics: readonly string[] = covering && isCurtains(covering.kind) ? COVERING.curtainFabrics : COVERING.blindFabrics
  // A fabric typed elsewhere (or from an older list) is still shown, as picked.
  const fabricChips = [...new Set([...fabrics, ...(covering?.fabric ? [covering.fabric] : [])])].map((fabric) => ({ value: fabric, name: fabric }))
  const pickKind = (value: string) => {
    if (value === BUILDER.none) {
      onChange(null)

      return
    }

    const kind = value as CoveringKind
    const list: readonly string[] = isCurtains(kind) ? COVERING.curtainFabrics : COVERING.blindFabrics
    const fabric = covering && list.includes(covering.fabric) ? covering.fabric : list[0]

    onChange({ kind, fabric, style: covering?.style ?? CURTAIN_STYLE.RodPocket, color: covering?.color ?? COVERING.start.color, length: covering?.length ?? COVERING.start.length })
  }

  return (
    <div className="space-y-3" data-covering-fields>
      <ChoiceChips label={t("builder.kind")} chips={KIND_CHIPS} value={covering?.kind ?? BUILDER.none} onPick={pickKind} attribute="covering" />
      {covering && (
        <>
          {isCurtains(covering.kind) && (
            <ChoiceChips label={t("builder.curtainStyle")} chips={STYLE_CHIPS} value={covering.style ?? CURTAIN_STYLE.RodPocket}
              onPick={(style) => onChange({ ...covering, style })} attribute="curtain-style" />
          )}
          <ChoiceChips label={t("builder.madeOf")} chips={fabricChips} value={covering.fabric} onPick={(fabric) => onChange({ ...covering, fabric })} attribute="covering-fabric" />
          {isCurtains(covering.kind) && (
            <ChoiceChips
              label={t("builder.length")}
              chips={LENGTH_CHIPS}
              value={covering.length}
              onPick={(length) => onChange({ ...covering, length: length as CurtainLength })}
              attribute="curtain-length"
            />
          )}
          <ColorChoice
            compact
            label={isCurtains(covering.kind) ? t("builder.coveringCurtains") : t("builder.coveringBlind")}
            value={covering.color}
            colors={COVERING.colors}
            onPick={(color) => onChange({ ...covering, color })}
          />
        </>
      )}
    </div>
  )
}
