import { useId, useState } from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LIMITS } from "@/lib/constants"
import { t } from "@/lib/i18n"

/**
 * A password with a button to show it. A new password says how long it has to be.
 * @param props.label - The field's name.
 * @param props.value - What is typed.
 * @param props.onChange - Called as it is typed.
 * @param props.isNew - A password being chosen, not one to remember.
 * @param props.invalid - Marks the field after a refused attempt.
 * @param props.autoFocus - Focuses the field when the page opens.
 */
export function PasswordField({ label, value, onChange, isNew, invalid, autoFocus }: {
  label: string
  value: string
  onChange: (value: string) => void
  isNew: boolean
  invalid: boolean
  autoFocus?: boolean
}) {
  const [shown, setShown] = useState(false)
  const id = useId()

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          required
          minLength={isNew ? LIMITS.minPasswordLength : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={isNew ? `${id}-hint` : undefined}
          autoFocus={autoFocus}
          className="pr-10"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-1/2 right-1.5 -translate-y-1/2"
          aria-label={shown ? t("auth.hidePassword") : t("auth.showPassword")}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
        >
          {shown ? <EyeOffIcon /> : <EyeIcon />}
        </Button>
      </div>
      {isNew && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {t("auth.passwordHint", { count: LIMITS.minPasswordLength })}
        </p>
      )}
    </div>
  )
}
