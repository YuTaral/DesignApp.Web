import { Textarea } from "@/components/ui/textarea"
import { BUILDER } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** An appearance request saved on the plan item, never in the shared product listing. */
export function PhotoInstructions({ value, onChange }: { value?: string | null; onChange: (note: string) => void }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      Additional photo instructions (optional)
      <Textarea value={value ?? ""} maxLength={BUILDER.maxPhotoInstructions} data-photo-instructions
        placeholder={t("builder.describeAnExtraDetail")} onChange={(event) => onChange(event.target.value)} />
      <span className="flex justify-between gap-2 text-xs font-normal text-muted-foreground">
        {t("builder.onlyForThisProduct")}
        <span className="tabular-nums">{value?.length ?? 0}/{BUILDER.maxPhotoInstructions}</span>
      </span>
    </label>
  )
}
