import type { ReactNode } from "react"
import { cn } from "cn"
import { CheckIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { PhotoColorsEditor } from "@/features/builder/photo/photo-colors-editor"
import { PHOTO_PALETTES } from "@/features/builder/photo/photo-palettes"
import { BUILDER, PHOTO_STYLE, PHOTO_STYLE_NAMES, ROOM_TYPE, ROOM_TYPE_NAMES, type PhotoStyle, type RoomType } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"
import type { RedesignChoices } from "./choices"

const chosenClass = "border-primary bg-accent text-accent-foreground"
const rise = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" as const } },
}

/**
 * One group of choices, rising in after the one before it.
 * @param props.title - The group's name.
 * @param props.optional - Whether it may be left empty.
 */
function Group({ title, optional, children }: { title: string; optional?: boolean; children: ReactNode }) {
  return (
    <motion.div variants={rise} role="group" aria-label={title} className="min-w-0 space-y-2.5">
      <p className="text-sm font-semibold">
        {title}
        {optional && <span className="ml-1.5 font-normal text-muted-foreground">{t("redesign.optional")}</span>}
      </p>
      {children}
    </motion.div>
  )
}

/**
 * Everything a redesign can be asked for: the room type, a style, a color palette (whose colors can then be changed, as
 * in the builder's photo dialog) and the user's own words. Tapping a picked palette again takes it back.
 * @param props.value - What is picked.
 * @param props.onChange - Picks something else.
 */
export function RedesignOptions({ value, onChange }: { value: RedesignChoices; onChange: (value: RedesignChoices) => void }) {
  return (
    <motion.div initial="hidden" animate="shown" transition={{ staggerChildren: 0.07, delayChildren: 0.1 }} className="space-y-6">
      <Group title={t("redesign.roomType")}>
        <NativeSelect aria-label={t("redesign.roomType")} value={value.roomType ?? ""} data-redesign-room
          onChange={(event) => onChange({ ...value, roomType: (event.target.value || null) as RoomType | null })}>
          <option value="" disabled>{t("redesign.roomTypePlaceholder")}</option>
          {Object.values(ROOM_TYPE).map((type) => <option key={type} value={type}>{ROOM_TYPE_NAMES[type]}</option>)}
        </NativeSelect>
      </Group>
      <Group title={t("redesign.style")} optional>
        <NativeSelect aria-label={t("redesign.style")} value={value.style ?? ""} data-redesign-style
          onChange={(event) => onChange({ ...value, style: (event.target.value || null) as PhotoStyle | null })}>
          <option value="">{t("redesign.styleCurrent")}</option>
          {Object.values(PHOTO_STYLE).filter((style) => style !== PHOTO_STYLE.AsBuilt).map((style) => (
            <option key={style} value={style}>{PHOTO_STYLE_NAMES[style].name}</option>
          ))}
        </NativeSelect>
        <AnimatePresence initial={false}>
          {value.style && (
            <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden text-xs text-muted-foreground">
              {PHOTO_STYLE_NAMES[value.style].looks}
            </motion.p>
          )}
        </AnimatePresence>
      </Group>
      <Group title={t("redesign.palette")} optional>
        <div className="grid grid-cols-2 gap-2">
          {PHOTO_PALETTES.map((preset) => {
            const { name, colors } = preset
            const on = value.palette?.name === name

            return (
              <motion.button key={name} type="button" whileHover={{ y: -2 }} whileTap={{ scale: 0.96 }} aria-pressed={on}
                onClick={() => onChange({ ...value, palette: on ? null : preset })} data-redesign-palette={name}
                className={cn("relative flex min-w-0 flex-col gap-1.5 rounded-xl border p-2 text-left text-xs font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
                  on ? cn(chosenClass, "ring-1 ring-primary") : "hover:bg-muted")}>
                <span className="grid h-6 w-full grid-cols-[6fr_3fr_1fr_0.6fr] overflow-hidden rounded-md" aria-hidden>
                  {colors.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
                </span>
                {t(`palette.${name}` as MessageKey)}
                <AnimatePresence>
                  {on && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 26 }}
                      className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden>
                      <CheckIcon className="size-3" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            )
          })}
        </div>
        <AnimatePresence initial={false}>
          {value.palette && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <PhotoColorsEditor value={value.palette} narrow onPick={(palette) => onChange({ ...value, palette })} />
            </motion.div>
          )}
        </AnimatePresence>
      </Group>
      <motion.div variants={rise} className="space-y-2.5">
        <Label htmlFor="redesign-words" className="text-sm font-semibold">
          {t("redesign.words")}
          <span className="font-normal text-muted-foreground">{t("redesign.optional")}</span>
        </Label>
        <Textarea id="redesign-words" value={value.words} maxLength={BUILDER.instructionsLength} rows={3} placeholder={t("redesign.wordsPlaceholder")}
          onChange={(event) => onChange({ ...value, words: event.target.value })} />
      </motion.div>
    </motion.div>
  )
}
