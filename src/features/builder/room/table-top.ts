import { BUILDER, ITEM_FORM, ITEM_SHAPE } from "@/lib/constants"
import { t } from "@/lib/i18n"
import type { PlanItem } from "../types"

/** The independently selectable outlines for a tabletop. Older catalog shapes are resolved below. */
export const TABLE_TOP_NAMES = {
  get [ITEM_FORM.Rectangular]() {
    return t("builder.tableRectangle")
  },
  get [ITEM_FORM.Square]() {
    return t("builder.tableSquare")
  },
  get [ITEM_FORM.Circular]() {
    return t("builder.tableCircle")
  },
  get [ITEM_FORM.Oval]() {
    return t("builder.tableOval")
  },
  get [ITEM_FORM.Hexagonal]() {
    return t("builder.tableHexagon")
  },
  get [ITEM_FORM.Octagonal]() {
    return t("builder.tableOctagon")
  },
} as const

/** A tabletop outline a user can choose independently of the catalog variant. */
export type TableTopForm = keyof typeof TABLE_TOP_NAMES
type TableOutline = Pick<PlanItem, "label" | "shape" | "form" | "width" | "depth">

/** Older side and dining tables can use the cylinder or box model before their first tabletop edit. */
export function usesLegacyTableShape(item: Pick<PlanItem, "label" | "shape">) {
  return (item.shape === ITEM_SHAPE.Cylinder && BUILDER.tableWords.test(item.label))
    || (item.shape === ITEM_SHAPE.Box && BUILDER.sideTableWords.test(item.label))
}

/** Whether the product has a configurable tabletop. */
export function hasTableTop(item: Pick<PlanItem, "label" | "shape">) {
  return (item.shape === ITEM_SHAPE.Table && !BUILDER.tableTopExclusions.test(item.label)) || usesLegacyTableShape(item)
}

/** Whether the user has set the tabletop separately from the table's catalog variant. */
export function hasCustomTableTop(form: PlanItem["form"]) {
  return Object.hasOwn(TABLE_TOP_NAMES, form)
}

/** Resolves the selected outline plus older catalog circles, ovals, and L-shaped desks. */
export function tableTopForm(item: TableOutline): TableTopForm | typeof ITEM_FORM.LShaped {
  if (hasCustomTableTop(item.form) || item.form === ITEM_FORM.LShaped) {
    return item.form as TableTopForm | typeof ITEM_FORM.LShaped
  }

  if (item.form === ITEM_FORM.Round || (item.shape === ITEM_SHAPE.Cylinder && usesLegacyTableShape(item))) {
    return item.width === item.depth ? ITEM_FORM.Circular : ITEM_FORM.Oval
  }

  return item.shape === ITEM_SHAPE.Box && item.width === item.depth ? ITEM_FORM.Square : ITEM_FORM.Rectangular
}

/** Displays a table's name without a catalog adjective that could contradict its chosen tabletop. */
export function tableDisplayLabel(item: Pick<PlanItem, "label" | "form">) {
  return hasCustomTableTop(item.form) ? item.label.replace(BUILDER.tableShapeWords, "").trim() || item.label : item.label
}

/** The tabletop label used by the inspector. */
export function tableTopName(item: TableOutline) {
  const form = tableTopForm(item)

  return form === ITEM_FORM.LShaped ? t("builder.lShaped") : TABLE_TOP_NAMES[form]
}

/** The explicit shapes that stay square or circular when resized. */
export function hasEqualTableSides(form: PlanItem["form"]) {
  return form === ITEM_FORM.Square || form === ITEM_FORM.Circular
}

/** Whether an outline is an ellipse, including older items with the original round form. */
export function isEllipticalTop(form: PlanItem["form"]) {
  return form === ITEM_FORM.Circular || form === ITEM_FORM.Oval || form === ITEM_FORM.Round
}

/** The shared polygon perimeter in the table's local coordinates, for the plan and the 3D model. */
export function tabletopCorners(form: PlanItem["form"], width: number, depth: number): [number, number][] | null {
  const chamfer = (Math.SQRT2 - 1) / 2
  const normalized: [number, number][] | null = form === ITEM_FORM.Hexagonal
    ? [[-0.5, 0], [-0.25, -0.5], [0.25, -0.5], [0.5, 0], [0.25, 0.5], [-0.25, 0.5]]
    : form === ITEM_FORM.Octagonal
      ? [[-0.5, -chamfer], [-chamfer, -0.5], [chamfer, -0.5], [0.5, -chamfer],
        [0.5, chamfer], [chamfer, 0.5], [-chamfer, 0.5], [-0.5, chamfer]]
      : null

  return normalized?.map(([x, y]) => [x * width, y * depth]) ?? null
}
