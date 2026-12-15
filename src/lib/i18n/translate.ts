import { DEFAULT_LANGUAGE, type Language } from "@/lib/constants/languages"

import { bg } from "./bg"
import { en, type MessageKey } from "./en"
import type { Message, MessageValues } from "./types"

/** Every language's messages. A language may leave a message out: `translate` then uses the default language's. */
export const DICTIONARIES: Record<Language, Partial<Record<MessageKey, Message>>> = { en: en as Record<MessageKey, Message>, bg }

/** The plural rules of each language, made once. */
const pluralRules: Partial<Record<Language, Intl.PluralRules>> = {}

/**
 * Looks a message up in a language and fills it in; a message the language lacks comes in the default language.
 * @param language - The language to read.
 * @param key - The message's key.
 * @param values - What `{name}` marks take; `count` also chooses the singular or the plural form.
 * @returns The text.
 */
export function translate(language: Language, key: MessageKey, values?: MessageValues): string {
  const entry: Message = DICTIONARIES[language][key] ?? DICTIONARIES[DEFAULT_LANGUAGE][key] ?? key
  let text = typeof entry === "string" ? entry : entry[pluralFor(language, Number(values?.count))]

  if (values) {
    text = text.replace(/\{(\w+)\}/g, (mark, name: string) => String(values[name] ?? mark))
  }

  return text
}

/**
 * Which form of a message a count takes in a language.
 * @param language - The language whose rules apply.
 * @param count - The number.
 */
function pluralFor(language: Language, count: number): "one" | "other" {
  pluralRules[language] ??= new Intl.PluralRules(language)

  return pluralRules[language].select(count) === "one" ? "one" : "other"
}
