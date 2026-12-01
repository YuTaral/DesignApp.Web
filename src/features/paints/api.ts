import { useQuery } from "@tanstack/react-query"

import { getJson } from "@/lib/api"
import { API, QUERY_KEYS } from "@/lib/constants"

/** One real paint (mirrors the API's PaintResponse). */
export type Paint = {
  /** Its reference, such as "ral-classic/9010". */
  ref: string
  /** The code shops use, such as "RAL 9010". */
  code: string
  /** Such as "Pure white". */
  name: string
  /** Its on-screen color, "#RRGGBB". */
  color: string
}

/** A set of real paints, such as RAL Classic (mirrors the API's PaletteResponse). */
export type Palette = {
  /** Such as "ral-classic". */
  id: string
  name: string
  /** Where the colors come from and how exact they are. */
  notice: string
  paints: Paint[]
}

/** Loads the paint palettes; they change only with a new release. */
export function usePalettes() {
  return useQuery({
    queryKey: QUERY_KEYS.palettes,
    queryFn: ({ signal }) => getJson<Palette[]>(API.palettes, signal),
    staleTime: Infinity,
  })
}
