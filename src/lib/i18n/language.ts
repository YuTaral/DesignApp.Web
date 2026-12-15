import { useSyncExternalStore } from "react"

import { DEFAULT_LANGUAGE, LANGUAGE, LANGUAGE_STORAGE_KEY, type Language } from "@/lib/constants/languages"

import type { MessageKey } from "./en"
import { DICTIONARIES, translate } from "./translate"
import type { MessageValues } from "./types"

/**
 * Whether a value is one of the app's languages.
 * @param value - Such as a stored choice or a browser's language code.
 */
export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (Object.values(LANGUAGE) as string[]).includes(value)
}

/**
 * The language to start in: the saved choice, else the first of the browser's languages that the app offers (`bg-BG`
 * counts as `bg`), else the default.
 */
export function detectLanguage(): Language {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY)

    if (isLanguage(stored)) {
      return stored
    }
  } catch {
    // Storage can be blocked (private mode); the browser's language decides.
  }

  const preferred = (typeof navigator === "undefined" ? [] : navigator.languages ?? [navigator.language])
    .map((code) => code.toLowerCase().split("-")[0])
    .find(isLanguage)

  return preferred ?? DEFAULT_LANGUAGE
}

/** The language in use, and who wants to know when it changes. */
let current: Language = detectLanguage()
const listeners = new Set<() => void>()

/** Keeps `<html lang>` in step, for screen readers, hyphenation and the browser's own translation offer. */
function applyToPage() {
  if (typeof document !== "undefined") {
    document.documentElement.lang = current
  }
}

applyToPage()

/** The language in use. */
export function getLanguage(): Language {
  return current
}

/**
 * Switches the language: remembers it, updates `<html lang>` and tells the app.
 * @param language - The new language.
 */
export function setLanguage(language: Language) {
  if (language === current) {
    return
  }

  current = language

  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Storage can be blocked: the choice then lasts until the page closes.
  }

  applyToPage()
  listeners.forEach((listener) => listener())
}

/**
 * Calls a function whenever the language changes.
 * @param listener - What to call.
 * @returns Stops the calls.
 */
export function subscribeLanguage(listener: () => void) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

/** The language in use, as a hook: the component draws again when it changes. */
export function useLanguage(): Language {
  return useSyncExternalStore(subscribeLanguage, getLanguage)
}

/**
 * A message in the language in use. Read when it is called, so a constant or a toast needs no hook; a page redraws
 * from its top when the language changes (`LanguageProvider`).
 * @param key - The message's key (a typo or a missing key is a type error).
 * @param values - What `{name}` marks take; `count` chooses the singular or plural form.
 */
export function t(key: MessageKey, values?: MessageValues): string {
  return translate(current, key, values)
}

/**
 * A message the app knows by a key made from data (a sample house's id, say), or the data's own text when there is none.
 * @param key - The key to look for.
 * @param fallback - What to show when the app has no message for the key.
 */
export function tryT(key: string, fallback: string): string {
  return key in DICTIONARIES.en ? translate(current, key as MessageKey) : fallback
}
