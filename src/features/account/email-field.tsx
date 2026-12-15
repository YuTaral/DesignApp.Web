import { useId } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { t } from "@/lib/i18n"

/**
 * The account pages' email field, focused when the page opens.
 * @param props.value - What is typed.
 * @param props.onChange - Called as it is typed.
 * @param props.invalid - Marks the field after a refused attempt.
 */
export function EmailField({ value, onChange, invalid }: { value: string; onChange: (value: string) => void; invalid: boolean }) {
  const id = useId()

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{t("auth.email")}</Label>
      <Input
        id={id}
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid}
        autoFocus
      />
    </div>
  )
}
