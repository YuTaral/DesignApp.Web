/** The languages the app offers; kept apart from the other constants so the translation code can read it without a cycle. */

/** The storage key of the language the user picked (`STORAGE_KEYS.language`). */
export const LANGUAGE_STORAGE_KEY = "designapp-language"

/**
 * The languages the app is written in (their codes, as in `<html lang>` and the `Accept-Language` header). To add one:
 * add its code here and its name to `LANGUAGES`, then a folder of messages beside `src/lib/i18n/bg` (the unit test lists
 * what is missing); the API's messages follow in `Constants.Translations`.
 */
export const LANGUAGE = { en: "en", bg: "bg" } as const

export type Language = (typeof LANGUAGE)[keyof typeof LANGUAGE]

/** The language used when none is picked and the browser's isn't offered; every missing message falls back to it too. */
export const DEFAULT_LANGUAGE: Language = LANGUAGE.en

/** The languages in the switcher, each named in itself (so it can be found from any language). */
export const LANGUAGES: readonly { code: Language; name: string }[] = [
  { code: LANGUAGE.en, name: "English" },
  { code: LANGUAGE.bg, name: "Български" },
]
