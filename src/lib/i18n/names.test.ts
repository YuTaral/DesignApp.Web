import { afterEach, describe, expect, it } from "vitest"

import { LANGUAGE } from "@/lib/constants/languages"
import { FLOOR_MATERIALS, OBJECT_STYLES, WORKTOP } from "@/lib/constants"

import { namesBg } from "./bg/names"
import { setLanguage } from "./language"
import { matchesName, tn } from "./names"

/** The API's catalog file as text, when the API repo is beside this one (the tests that need it skip otherwise). */
const CATALOG = Object.values(
  import.meta.glob<string>("../../../../DesignApp.Api/src/DesignApp.Infrastructure/Builder/catalog.json", { query: "?raw", import: "default", eager: true }),
)[0]

/** Every text of the catalog the user reads: labels, variant names, materials, decorations, dressing. */
function catalogTexts(): string[] {
  const texts = new Set<string>()
  const read = (node: unknown, key = "") => {
    if (Array.isArray(node)) {
      node.forEach((item) => read(item, key))
    } else if (node && typeof node === "object") {
      Object.entries(node).forEach(([name, value]) => read(value, name))
    } else if (typeof node === "string" && ["label", "name", "decorations", "dressing"].includes(key)) {
      texts.add(node)
    }
  }
  const catalog = JSON.parse((CATALOG ?? "{}").replace(/^\uFEFF/, "")) as { materials?: Record<string, string[]> }

  read({ ...catalog, materials: undefined })
  Object.values(catalog.materials ?? {}).flat().forEach((material) => texts.add(material))

  return [...texts]
}

afterEach(() => setLanguage(LANGUAGE.en))

describe("tn", () => {
  it("shows English as it is and Bulgarian when that is the language", () => {
    expect(tn("three-seat sofa")).toBe("three-seat sofa")

    setLanguage(LANGUAGE.bg)

    expect(tn("three-seat sofa")).toBe("триместен диван")
  })

  it("keeps a capital at the start and leaves unknown names alone", () => {
    setLanguage(LANGUAGE.bg)

    expect(tn("Three-seat sofa")).toBe("Триместен диван")
    expect(tn("my own thing")).toBe("my own thing")
  })

  it("searches in both languages", () => {
    setLanguage(LANGUAGE.bg)

    expect(matchesName("three-seat sofa", "диван")).toBe(true)
    expect(matchesName("three-seat sofa", "sofa")).toBe(true)
    expect(matchesName("three-seat sofa", "маса")).toBe(false)
  })
})

describe("Bulgarian names", () => {
  it.skipIf(!CATALOG)("cover every text of the API's catalog", () => {
    const missing = catalogTexts().filter((text) => !namesBg[text.toLowerCase()])

    expect(missing).toEqual([])
  })

  it("cover the object styles and the worktop and floor materials", () => {
    const texts = [...Object.values(OBJECT_STYLES), ...WORKTOP.materials, ...Object.values(FLOOR_MATERIALS).flat()]
    const missing = texts.filter((text) => !namesBg[text.toLowerCase()])

    expect(missing).toEqual([])
  })
})
