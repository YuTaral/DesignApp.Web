import { Button } from "@/components/ui/button"
import { TIME_OF_DAY_NAMES } from "@/lib/constants"
import type { Plan, PlanItem } from "../types"
import { ChoiceChips } from "./choice-chips"
import { PanelSection } from "./panel-section"
import { givesLight, isLightOn } from "../room/lights"
import { lazyList, t } from "@/lib/i18n"

/** The switch's two positions as chips. */
const SWITCH_CHIPS = lazyList(() => [
  { value: "on", name: t("builder.switchOn") },
  { value: "off", name: t("builder.switchOff") },
])

/**
 * The On and Off switch of something that gives light (a lamp, a ceiling light, a wall sconce, a piece with a table lamp,
 * cabinets with under-cabinet lights): it shows whether the light is on now. Until it is switched it follows the time of
 * day (on in the evening), which it says; once switched it stays so, with a way back to following the time of day.
 * Nothing for what gives no light.
 * @param props.plan - The room, for its time of day.
 * @param props.item - The product draft.
 * @param props.onChange - Changes the draft's switch value.
 */
export function LightSwitch({ plan, item, onChange }: { plan: Plan; item: PlanItem; onChange: (lit: boolean | null) => void }) {
  const on = isLightOn(item, plan.finish.timeOfDay)
  const following = item.lit == null

  if (!givesLight(item)) {
    return null
  }

  return (
    <PanelSection name="settings-light-switch" title={t("builder.light")} summary={on ? t("builder.switchOn").toLowerCase() : t("builder.switchOff").toLowerCase()}>
      <div className="space-y-1.5" data-light-switch={on ? "on" : "off"}>
        <ChoiceChips label={t("builder.switch")} chips={SWITCH_CHIPS} value={on ? "on" : "off"} onPick={(value) => onChange(value === "on")} attribute="light" />
        {following ? (
          <p className="text-xs text-muted-foreground">
            {t("builder.followsTimeOfDay", { time: TIME_OF_DAY_NAMES[plan.finish.timeOfDay].name.toLowerCase() })}
          </p>
        ) : (
          <Button variant="ghost" size="xs" onClick={() => onChange(null)} data-light-follow>
            {t("builder.followTheTimeOf")}
          </Button>
        )}
      </div>
    </PanelSection>
  )
}
