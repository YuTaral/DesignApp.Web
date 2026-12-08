import { Button } from "@/components/ui/button"
import { SwatchFan } from "@/components/swatch-fan"

/**
 * The end of an account form: why the last try was refused, and the submit button.
 * @param props.error - The message, if any.
 * @param props.pending - Whether the form is being sent.
 * @param props.label - The button's text.
 * @param props.busy - Its text while sending.
 * @param props.disabled - Whether it can't be sent yet.
 */
export function FormEnd({ error, pending, label, busy, disabled }: {
  error: string | null
  pending: boolean
  label: string
  busy: string
  disabled?: boolean
}) {
  return (
    <>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" once disabled={pending || disabled}>
        {pending && <SwatchFan icon="inline-start" />}
        {pending ? busy : label}
      </Button>
    </>
  )
}
