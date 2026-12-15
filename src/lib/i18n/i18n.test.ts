import { describe, expect, it } from "vitest"

import { LANGUAGE } from "@/lib/constants/languages"
import { ROOM_TYPE_NAMES } from "@/lib/constants"

import { setLanguage, t } from "./language"
import { DICTIONARIES, translate } from "./translate"
import type { MessageKey } from "./en"

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
const forms = (message: unknown): string[] => (typeof message === "string" ? [message] : Object.values(message as Record<string, string>))

describe("dictionaries", () => {
  it("give Bulgarian exactly the keys English has", () => {
    const english = Object.keys(DICTIONARIES.en).sort()
    const bulgarian = Object.keys(DICTIONARIES.bg).sort()

    expect(bulgarian).toEqual(english)
  })

  it("keep each message's {placeholders} and plural forms in both languages", () => {
    const problems: string[] = []

    for (const key of Object.keys(DICTIONARIES.en) as MessageKey[]) {
      const en = DICTIONARIES.en[key]!
      const bg = DICTIONARIES.bg[key]!

      if (typeof en !== typeof bg) {
        problems.push(`${key}: plural in only one language`)
        continue
      }

      const enMarks = new Set(forms(en).flatMap(placeholders))
      const bgMarks = new Set(forms(bg).flatMap(placeholders))

      if ([...enMarks].sort().join() !== [...bgMarks].sort().join()) {
        problems.push(`${key}: {${[...enMarks]}} vs {${[...bgMarks]}}`)
      }
    }

    expect(problems).toEqual([])
  })

  it("have no empty Bulgarian message", () => {
    const empty = (Object.keys(DICTIONARIES.bg) as MessageKey[]).filter((key) => forms(DICTIONARIES.bg[key]).some((text) => !text.trim()))

    expect(empty).toEqual([])
  })
})

describe("translate", () => {
  it("fills {name} marks", () => {
    expect(translate(LANGUAGE.en, "builder.addLabel", { label: "sofa" })).toBe("Add sofa")
    expect(translate(LANGUAGE.bg, "builder.addLabel", { label: "диван" })).toBe("Добави диван")
  })

  it("picks the singular or the plural form by count", () => {
    expect(translate(LANGUAGE.en, "builder.modulesSelected", { count: 1 })).toBe("1 module selected")
    expect(translate(LANGUAGE.en, "builder.modulesSelected", { count: 3 })).toBe("3 modules selected")
    expect(translate(LANGUAGE.bg, "builder.modulesSelected", { count: 1 })).toBe("Избран е 1 модул")
    expect(translate(LANGUAGE.bg, "builder.modulesSelected", { count: 3 })).toBe("Избрани са 3 модула")
  })

  it("falls back to English when a language lacks the key, and to the key when nobody has it", () => {
    const saved = DICTIONARIES.bg["builder.mixed"]

    delete DICTIONARIES.bg["builder.mixed"]
    expect(translate(LANGUAGE.bg, "builder.mixed")).toBe("Mixed")
    DICTIONARIES.bg["builder.mixed"] = saved

    expect(translate(LANGUAGE.en, "no.such.key" as MessageKey)).toBe("no.such.key")
  })

  it("leaves a mark alone when no value is given for it", () => {
    expect(translate(LANGUAGE.en, "builder.addLabel", {})).toBe("Add {label}")
  })
})

describe("the language in use", () => {
  it("changes what t() and the name tables read", () => {
    setLanguage(LANGUAGE.bg)
    const bulgarianName = ROOM_TYPE_NAMES.Kitchen
    const bulgarianText = t("builder.mixed")

    setLanguage(LANGUAGE.en)

    expect(bulgarianName).not.toBe(ROOM_TYPE_NAMES.Kitchen)
    expect(bulgarianText).toBe("Смесено")
    expect(ROOM_TYPE_NAMES.Kitchen).toBe("Kitchen")
  })
})
