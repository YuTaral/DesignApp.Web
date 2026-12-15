import type { Language } from "@/lib/constants/languages"

import { getLanguage, t } from "./language"
import type { MessageKey } from "./en"

/**
 * A table of names that reads each in the language in use when it is looked up, so a constant such as
 * `ROOM_TYPE_NAMES[type]` is always current. The names are the messages `<prefix>.<key>`.
 * @param prefix - The messages' prefix, such as `enum.ROOM_TYPE_NAMES`.
 * @param keys - The table's keys.
 */
export function localizedNames<K extends string>(prefix: string, keys: readonly K[]): Record<K, string> {
  const names = {} as Record<K, string>

  for (const key of keys) {
    Object.defineProperty(names, key, {
      enumerable: true,
      get: () => t(`${prefix}.${key}` as MessageKey),
    })
  }

  return names
}

/**
 * Like `localizedNames`, for entries of several texts (a name and what it looks like): the messages are
 * `<prefix>.<key>.<field>`.
 * @param prefix - The messages' prefix.
 * @param keys - The table's keys.
 * @param fields - The texts each entry has, such as `["name", "looks"]`.
 */
export function localizedFields<K extends string, F extends string>(prefix: string, keys: readonly K[], fields: readonly F[]): Record<K, Record<F, string>> {
  const table = {} as Record<K, Record<F, string>>

  for (const key of keys) {
    const entry = {} as Record<F, string>

    for (const field of fields) {
      Object.defineProperty(entry, field, {
        enumerable: true,
        get: () => t(`${prefix}.${key}.${field}` as MessageKey),
      })
    }

    table[key] = entry
  }

  return table
}

/**
 * A list built from names that change with the language (the chips of a choice, say), made again when the language
 * changes: it reads like the array itself, so a module can keep it as a constant.
 * @param make - Builds the list; called again, once, after each change of language.
 */
export function lazyList<T>(make: () => readonly T[]): T[] {
  let language: Language | undefined
  let list: readonly T[] = []

  const current = () => {
    if (language !== getLanguage()) {
      language = getLanguage()
      list = make()
    }

    return list
  }

  return new Proxy([] as T[], {
    get: (_target, key) => Reflect.get(current(), key),
    has: (_target, key) => Reflect.has(current(), key),
  })
}
