import { tn } from "@/lib/i18n"

import type { CatalogObject } from "../types"

/**
 * Whether a catalog object matches what the user typed: every word appears in its name or one of its types' names (in English or the language in use);
 * everything matches nothing typed.
 * @param object - The object.
 * @param query - What the user typed.
 */
export function matchesSearch(object: CatalogObject, query: string) {
  const words = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 0)
  const labels = [object.label, ...object.variants.map((v) => v.label)]
  const text = [...labels, ...labels.map(tn), object.category ?? ""].join(" ").toLowerCase()

  return words.every((word) => text.includes(word))
}
