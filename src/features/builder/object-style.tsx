import { ITEM_SHAPE, OBJECT_STYLES, type ItemShape, type ObjectStyle } from "@/lib/constants"
import { isCabinet } from "./fittings"
import { catalogDesigns } from "./catalog-designs"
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
function stylesFor(shape: ItemShape, label: string): readonly ObjectStyle[] {
  const designs = catalogDesigns(label)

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
export const productSelectClass = "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-sm focus-visible:outline-primary"

/** Uses product terminology where two catalog pieces share the same construction. */
function designName(label: string, style: ObjectStyle) {
  if (/^glass-front upper cabinets$/i.test(label)) {
    const glassNames: Partial<Record<ObjectStyle, string>> = {
      SlabBarFront: "Glass doors · long bar pulls",
      ShakerKnobFront: "Framed glass · knobs",
      FlutedEdgeFront: "Fluted glass · edge pulls",
      HandlelessFront: "Glass doors · recessed pulls",
      ShakerCupFront: "Framed glass · cup pulls",
    }

    return glassNames[style] ?? OBJECT_STYLES[style]
  }

  if (/armchair|club chair/i.test(label) && style === "BenchSeat") {
    return "Single seat cushion · slim arms"
  }

  if (/sideboard|highboard/i.test(label)) {
    if (style === "OpenMedia") {
      return "Open display shelves · low plinth"
    }

    if (style === "ShakerMedia") {
      return "Framed doors · open display shelf"
    }
  }

  return OBJECT_STYLES[style]
}

/** Chooses an individual product’s design style, including its original catalog appearance. */
export function ObjectStyleChoice({ shape, label, value, onPick }: { shape: ItemShape; label: string; value?: ObjectStyle | null; onPick: (style: ObjectStyle | null) => void }) {
  const styles = stylesFor(shape, label)
  const choices = value && !styles.includes(value) ? [value, ...styles] : styles

  return (
    <label className="grid gap-1 text-sm font-medium">
      Style
      <select aria-label="Style" className={productSelectClass} value={value ?? ""} onChange={(event) => onPick((event.target.value || null) as ObjectStyle | null)}>
        <option value="">Catalog original</option>
        {choices.map((style) => <option key={style} value={style}>{designName(label, style)}</option>)}
      </select>
    </label>
  )
}
