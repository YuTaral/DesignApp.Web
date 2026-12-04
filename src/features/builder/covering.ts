import { BUILDER, COVERING_KIND, CURTAIN_STYLE, type CoveringKind, type CurtainStyle } from "@/lib/constants"

/**
 * Whether a window covering is curtains (which hang to a length), not blinds.
 * @param kind - The covering.
 */
export function isCurtains(kind: CoveringKind) {
  return kind === COVERING_KIND.Sheers || kind === COVERING_KIND.Curtains || kind === COVERING_KIND.SheersAndCurtains
}

/** The fabric's folds, depth and distance below its hardware, in metres, shared by the wall and 3D views. */
export function curtainHeading(style: CurtainStyle = CURTAIN_STYLE.RodPocket) {
  const { folds, foldDepth } = BUILDER.scene.coverings

  switch (style) {
    case CURTAIN_STYLE.Eyelet: return { style, folds: 5, depth: 0.045, gap: -0.035 }
    case CURTAIN_STYLE.PinchPleat: return { style, folds: 4, depth: 0.044, gap: 0.025 }
    case CURTAIN_STYLE.Wave: return { style, folds: 4, depth: 0.055, gap: 0.018 }
    case CURTAIN_STYLE.TabTop: return { style, folds: 5, depth: 0.023, gap: 0.075 }
    case CURTAIN_STYLE.PencilPleat: return { style, folds: 13, depth: 0.018, gap: 0.025 }
    default: return { style, folds, depth: foldDepth, gap: 0 }
  }
}
