import type { MessageKey } from "../en"
import type { Message } from "../types"
import { commonBg } from "./common"
import { enumsBg } from "./enums"
import { messagesBg } from "./messages"
import { homeBg } from "./home"
import { authBg } from "./auth"
import { galleryBg } from "./gallery"
import { designsBg } from "./designs"
import { photosBg } from "./photos"
import { builderBg } from "./builder"
import { blogBg } from "./blog"
import { redesignBg } from "./redesign"

/** The app's texts in Bulgarian: every key of the English file, so a missing one is a type error. */
export const bg: Record<MessageKey, Message> = { ...messagesBg, ...commonBg, ...enumsBg, ...homeBg, ...authBg, ...galleryBg, ...designsBg, ...photosBg, ...builderBg, ...blogBg, ...redesignBg }
