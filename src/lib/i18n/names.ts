import { LANGUAGE, type Language } from "@/lib/constants/languages"

import { getLanguage } from "./language"
import { namesBg } from "./bg/names"

/** The names of the catalog in each language other than English, by their English text in lower case. */
const NAMES: Partial<Record<Language, Record<string, string>>> = { [LANGUAGE.bg]: namesBg }

/**
 * A catalog text (an object's or variant's name, a material, a decoration, a style) in the language in use. The English
 * text is what the plan keeps and the AI is given, so call this only to show it; a text with no translation (a name the
 * user or the AI made up) comes back as it is, and a capital at its start is kept.
 * @param text - The English text.
 * @returns The text in the language in use.
 */
export function tn(text: string): string {
  const found = NAMES[getLanguage()]?.[text.trim().toLowerCase()]

  if (!found) {
    return text
  }

  const first = text.trim()[0]

  return first !== first.toLowerCase() && first === first.toUpperCase() ? found[0].toUpperCase() + found.slice(1) : found
}

/**
 * Whether a catalog text matches what the user typed in a search, in English or in the language in use.
 * @param text - The English text.
 * @param query - What was typed, in lower case.
 */
export function matchesName(text: string, query: string): boolean {
  return text.toLowerCase().includes(query) || tn(text).toLowerCase().includes(query)
}
