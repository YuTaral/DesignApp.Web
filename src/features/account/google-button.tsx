import { useEffect, useEffectEvent, useState } from "react"
import { useRouter } from "@tanstack/react-router"
import { toast } from "sonner"

import { SwatchFan } from "@/components/swatch-fan"
import { Button } from "@/components/ui/button"
import { useAccountOptions, useGoogleSignIn } from "@/features/account/api"
import { GoogleLogo } from "@/features/account/google-logo"
import { googleWindow, type GoogleWindow } from "@/features/account/google-script"
import { errorMessage } from "@/lib/api"
import { MESSAGES } from "@/lib/constants"
import { safeRedirect } from "@/lib/redirect"
import { t } from "@/lib/i18n"

/**
 * "Continue with Google" under an "or" line; it opens Google's window to pick an account. Nothing shows when the server
 * has no Google client id or Google's script can't load.
 * @param props.redirect - Where to go afterwards.
 * @param props.done - The toast after signing in.
 * @param props.onSubmitted - Called when Google answers.
 * @param props.disabled - Whether it can't be used yet (the terms of a new account aren't accepted).
 */
export function GoogleButton({ redirect, done, onSubmitted, disabled = false }: { redirect?: string; done: string; onSubmitted: () => void; disabled?: boolean }) {
  const clientId = useAccountOptions().data?.googleClientId
  const signIn = useGoogleSignIn()
  const router = useRouter()
  const [google, setGoogle] = useState<GoogleWindow | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const error = blocked ? MESSAGES.googleWindowBlocked : signIn.error ? errorMessage(signIn.error) : null

  const onToken = useEffectEvent((token: string) => {
    onSubmitted()
    signIn.mutate(token, {
      onSuccess: ({ passwordRemoved }) => {
        toast.success(done)

        if (passwordRemoved) {
          toast.info(MESSAGES.googlePasswordRemoved, { duration: Infinity, closeButton: true })
        }

        router.history.push(safeRedirect(redirect))
      },
    })
  })

  useEffect(() => {
    const gone = new AbortController()

    if (!clientId) {
      return
    }

    googleWindow(clientId, (token) => onToken(token), () => setBlocked(true))
      .then((ready) => {
        if (!gone.signal.aborted) {
          setGoogle(ready)
        }
      })
      .catch(() => {
        if (!gone.signal.aborted) {
          setUnavailable(true)
        }
      })

    return () => gone.abort()
  }, [clientId])

  if (!clientId || unavailable) {
    return null
  }

  return (
    <div className="mt-4 space-y-4" data-google-sign-in>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("common.orDivider")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        disabled={!google || signIn.isPending || disabled}
        onClick={() => {
          setBlocked(false)
          signIn.reset()
          google?.requestAccessToken()
        }}
      >
        {signIn.isPending ? <SwatchFan icon="inline-start" /> : <GoogleLogo />}
        {signIn.isPending ? t("auth.signingIn") : t("auth.continueWithGoogle")}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
