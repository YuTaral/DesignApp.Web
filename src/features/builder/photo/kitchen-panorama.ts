import { ITEM_SHAPE, PHOTO_LOOK, PHOTO_STYLE, ROOM_TYPE, SHEEN, TIME_OF_DAY, type PhotoLook, type PhotoStyle, type Sheen, type TimeOfDay } from "@/lib/constants"
import type { Plan } from "../types"
import type { PhotoColors } from "./photo-palettes"

type KitchenFinish = { worktop: string; cabinetSheen: Sheen; time: TimeOfDay }

/** The kitchen pilot applies only finishes the 3D renderer can reproduce from every angle. */
const finishes: Record<PhotoStyle, KitchenFinish> = {
  [PHOTO_STYLE.AsBuilt]: { worktop: "oak", cabinetSheen: SHEEN.Matte, time: TIME_OF_DAY.Midday },
  [PHOTO_STYLE.Modern]: { worktop: "oak", cabinetSheen: SHEEN.Satin, time: TIME_OF_DAY.Midday },
  [PHOTO_STYLE.Scandinavian]: { worktop: "oak", cabinetSheen: SHEEN.Matte, time: TIME_OF_DAY.Morning },
  [PHOTO_STYLE.Boho]: { worktop: "terrazzo", cabinetSheen: SHEEN.Matte, time: TIME_OF_DAY.GoldenHour },
  [PHOTO_STYLE.Industrial]: { worktop: "concrete", cabinetSheen: SHEEN.Matte, time: TIME_OF_DAY.Midday },
  [PHOTO_STYLE.Japandi]: { worktop: "oak", cabinetSheen: SHEEN.Matte, time: TIME_OF_DAY.GoldenHour },
  [PHOTO_STYLE.MidCentury]: { worktop: "walnut", cabinetSheen: SHEEN.Satin, time: TIME_OF_DAY.GoldenHour },
  [PHOTO_STYLE.Farmhouse]: { worktop: "oak", cabinetSheen: SHEEN.Matte, time: TIME_OF_DAY.Morning },
  [PHOTO_STYLE.Coastal]: { worktop: "quartz", cabinetSheen: SHEEN.Satin, time: TIME_OF_DAY.Morning },
  [PHOTO_STYLE.Minimalist]: { worktop: "quartz", cabinetSheen: SHEEN.Matte, time: TIME_OF_DAY.Midday },
  [PHOTO_STYLE.Traditional]: { worktop: "Carrara marble", cabinetSheen: SHEEN.Satin, time: TIME_OF_DAY.Morning },
  [PHOTO_STYLE.ArtDeco]: { worktop: "Calacatta marble", cabinetSheen: SHEEN.Gloss, time: TIME_OF_DAY.Evening },
}

export function usesStyledKitchenPanorama(plan: Pick<Plan, "roomType">, look: PhotoLook) {
  return plan.roomType === ROOM_TYPE.Kitchen && look === PHOTO_LOOK.Automatic
}

/** Apply appearance to a transient layout. Geometry, openings and uploaded products remain intact. */
export function styledKitchenPanorama(plan: Plan, style: PhotoStyle, palette: PhotoColors): Plan {
  const appearance = finishes[style]
  const [primary, wood, accent] = palette
  const items = plan.items.map((item) => {
    if (item.productId) {
      return item
    }

    if (item.worktop) {
      return {
        ...item, color: primary, sheen: appearance.cabinetSheen,
        worktop: { ...item.worktop, material: appearance.worktop, color: wood },
      }
    }

    if (item.shape === ITEM_SHAPE.PendantLight) {
      return { ...item, color: accent, sheen: appearance.cabinetSheen }
    }

    return item
  })

  return { ...plan, items, finish: { ...plan.finish, timeOfDay: appearance.time } }
}
