import { ITEM_SHAPE, type ItemShape, type ObjectStyle } from "@/lib/constants"
import { isCabinet } from "./fittings"
import { catalogDesigns, objectStyleName } from "./catalog-designs"
import { isCeilingLight } from "./lights"

/** Retail style families drawn from Wayfair’s furniture and bed style guides and IKEA’s Shop by Style catalog. */
const families = {
  upholstered: ["Modern", "MidCentury", "Scandinavian", "Traditional", "Coastal", "Farmhouse", "Glam", "Transitional"],
  lighting: ["Modern", "Industrial", "MidCentury", "Traditional", "Farmhouse", "Glam"],
  textiles: ["Modern", "Bohemian", "Traditional", "Coastal", "Scandinavian", "Rustic"],
  cabinetry: ["Transitional", "Traditional", "Modern", "MidCentury", "Farmhouse", "Coastal"],
  architectural: ["Modern", "Traditional", "Farmhouse", "Transitional", "Industrial"],
  furniture: ["Modern", "MidCentury", "Scandinavian", "Traditional", "Industrial", "Farmhouse", "Coastal"],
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

/** Native select styling shared by the product choices. */
export const productSelectClass = "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-sm outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"

/** Chooses an individual product’s design style, including its original catalog appearance. */
export function ObjectStyleChoice({ shape, label, value, onPick }: { shape: ItemShape; label: string; value?: ObjectStyle | null; onPick: (style: ObjectStyle | null) => void }) {
  const styles = stylesFor(shape, label, value)
  const choices = value && !styles.includes(value) ? [value, ...styles] : styles

  return (
    <label className="grid gap-1 text-sm font-medium">
      Style
      <select aria-label="Style" className={productSelectClass} value={value ?? ""} onChange={(event) => onPick((event.target.value || null) as ObjectStyle | null)}>
        <option value="">Catalog original</option>
        {choices.map((style) => <option key={style} value={style}>{objectStyleName(label, style)}</option>)}
      </select>
    </label>
  )
}
