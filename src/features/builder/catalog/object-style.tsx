import { NativeSelect } from "@/components/ui/native-select"
import { ITEM_SHAPE, type ItemShape, type ObjectStyle } from "@/lib/constants"
import { isCabinet } from "../room/fittings"
import { catalogDesigns, objectStyleName } from "./catalog-designs"
import { isCeilingLight } from "../room/lights"
import { t } from "@/lib/i18n"

/**
 * The design styles offered for each kind of product: the ones designers and retailers name for 2026 and 2027 (organic
 * modern, Japandi, quiet luxury, Art Deco, new heritage), with the lasting ones that suit the kind. Styles no longer
 * offered (farmhouse, glam...) still show on a product saved with them.
 */
const families = {
  upholstered: ["OrganicModern", "Japandi", "QuietLuxury", "ArtDeco", "NewHeritage", "MidCentury", "Modern"],
  lighting: ["OrganicModern", "Japandi", "QuietLuxury", "ArtDeco", "NewHeritage", "MidCentury", "Industrial"],
  textiles: ["OrganicModern", "Japandi", "QuietLuxury", "ArtDeco", "NewHeritage", "Bohemian"],
  cabinetry: ["OrganicModern", "Japandi", "QuietLuxury", "NewHeritage", "ArtDeco", "Modern"],
  architectural: ["OrganicModern", "QuietLuxury", "NewHeritage", "ArtDeco", "Modern", "Industrial"],
  furniture: ["OrganicModern", "Japandi", "QuietLuxury", "ArtDeco", "NewHeritage", "MidCentury", "Modern", "Industrial"],
} satisfies Record<string, ObjectStyle[]>

/** Styles offered for the product being placed or edited. */
function stylesFor(shape: ItemShape, label: string, current?: ObjectStyle | null): readonly ObjectStyle[] {
  const designs = catalogDesigns(label, current)

  if (designs) {
    return designs
  }

  if (isCabinet({ shape, label })) {
    return families.cabinetry
  }

  switch (shape) {
    case ITEM_SHAPE.Sofa:
    case ITEM_SHAPE.Bed:
    case ITEM_SHAPE.Chair:
      return families.upholstered
    case ITEM_SHAPE.Rug:
    case ITEM_SHAPE.Plant:
    case ITEM_SHAPE.Picture:
      return families.textiles
    case ITEM_SHAPE.Window:
    case ITEM_SHAPE.Door:
    case ITEM_SHAPE.Archway:
    case ITEM_SHAPE.Niche:
      return families.architectural
    default:
      return isCeilingLight(shape) || shape === ITEM_SHAPE.Lamp ? families.lighting : families.furniture
  }
}

/** Chooses an individual product’s design style, including its original catalog appearance. */
export function ObjectStyleChoice({ shape, label, value, onPick }: { shape: ItemShape; label: string; value?: ObjectStyle | null; onPick: (style: ObjectStyle | null) => void }) {
  const styles = stylesFor(shape, label, value)
  const choices = value && !styles.includes(value) ? [value, ...styles] : styles

  return (
    <label className="grid gap-1 text-sm font-medium">
      {t("builder.style")}
      <NativeSelect aria-label={t("builder.style")} value={value ?? ""} onChange={(event) => onPick((event.target.value || null) as ObjectStyle | null)}>
        <option value="">{t("builder.catalogOriginal")}</option>
        {choices.map((style) => <option key={style} value={style}>{objectStyleName(label, style)}</option>)}
      </NativeSelect>
    </label>
  )
}
