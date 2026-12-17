import { messages } from "./messages"
import { common } from "./common"
import { enums } from "./enums"
import { home } from "./home"
import { auth } from "./auth"
import { gallery } from "./gallery"
import { designs } from "./designs"
import { photos } from "./photos"
import { builder } from "./builder"
import { blog } from "./blog"
import { redesign } from "./redesign"

/**
 * The app's texts in English, the source language: a flat object, each key `area.name` (`msg.*` the `MESSAGES`
 * constants, `nav.*` the header, and so on). Add an area's file here, then its Bulgarian twin in `../bg`.
 */
export const en = { ...messages, ...common, ...enums, ...home, ...auth, ...gallery, ...designs, ...photos, ...builder, ...blog, ...redesign } as const

/** The key of a message: a typo in `t("...")` is a type error. */
export type MessageKey = keyof typeof en
