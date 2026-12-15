import { useState, type FormEvent } from "react"
import { Link, useLocation, useRouter } from "@tanstack/react-router"
import { InfoIcon } from "lucide-react"
import { toast } from "sonner"

import { SwatchFan } from "@/components/swatch-fan"
import { Button } from "@/components/ui/button"
import { useForgotPassword, useResetPassword } from "@/features/account/api"
import { AuthCard } from "@/features/account/auth-card"
import { EmailField } from "@/features/account/email-field"
import { FormEnd } from "@/features/account/form-end"
import { PasswordField } from "@/features/account/password-field"
import { useResetCooldown } from "@/features/account/use-reset-cooldown"
import { errorMessage } from "@/lib/api"
import { MESSAGES, ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** The way back, under both pages. */
function BackToSignIn() {
  return (
    <p className="mt-6 text-center text-sm">
      <Link to={ROUTES.signIn} search={{}} className="font-medium underline-offset-4 hover:underline">
        {t("auth.backToSignIn")}
      </Link>
    </p>
  )
}

/** Route `/forgot-password`: asks for the email, then says to look in the inbox, with a wait before sending again. */
export function ForgotPasswordPage() {
  const send = useForgotPassword()
  const [email, setEmail] = useState("")
  const [sentTo, setSentTo] = useState<string | null>(null)
  const cooldown = useResetCooldown(sentTo ?? email)
  const error = send.error ? errorMessage(send.error) : null
  const waiting = cooldown.left > 0

  const request = (address: string) => {
    send.mutate(address, {
      onSuccess: () => {
        cooldown.start()
        setSentTo(address)
      },
    })
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()

    if (!waiting) {
      request(email.trim())
    }
  }

  if (sentTo) {
    return (
      <AuthCard
        title={t("auth.checkYourEmail")}
        text={t("auth.sentText", { email: sentTo })}
      >
        <p className="mt-4 flex gap-2 rounded-xl bg-accent p-3 text-sm text-accent-foreground">
          <InfoIcon className="mt-0.5 size-4 shrink-0" />
          {t("auth.canTFindIt")}
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="mt-4 grid gap-2">
          <Button size="lg" once disabled={waiting || send.isPending} onClick={() => request(sentTo)}>
            {send.isPending && <SwatchFan icon="inline-start" />}
            {send.isPending ? t("auth.sending") : waiting ? t("auth.sendAgainIn", { seconds: cooldown.left }) : t("auth.sendAgain")}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              send.reset()
              setSentTo(null)
            }}
          >
            {t("auth.useAnotherEmail")}
          </Button>
        </div>
        <BackToSignIn />
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t("auth.forgotYourPassword")} text={t("auth.enterYourAccountS")}>
      <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
        <EmailField value={email} onChange={setEmail} invalid={error !== null} />
        <FormEnd
          error={error}
          pending={send.isPending}
          label={waiting ? t("auth.sendAgainIn", { seconds: cooldown.left }) : t("auth.sendTheLink")}
          busy={t("auth.sending")}
          disabled={waiting}
        />
      </form>
      <BackToSignIn />
    </AuthCard>
  )
}

/** Route `/reset-password`: the emailed link, whose email and code are after the `#`. */
export function ResetPasswordPage() {
  const link = new URLSearchParams(useLocation({ select: (location) => location.hash }))
  const email = link.get("email")
  const token = link.get("token")

  if (!email || !token) {
    return (
      <AuthCard title={t("auth.thisLinkIsIncomplete")} text={t("auth.openTheLinkFrom")}>
        <NewLink />
        <BackToSignIn />
      </AuthCard>
    )
  }

  // Keyed by the code: a second link opened in the same tab starts a fresh form.
  return <NewPassword key={token} email={email} token={token} />
}

/** The way to a new email, when a link can't be used. */
function NewLink() {
  return (
    <Button size="lg" className="mt-6 w-full" asChild>
      <Link to={ROUTES.forgotPassword}>{t("auth.sendANewLink")}</Link>
    </Button>
  )
}

/**
 * The new password's form. Afterwards the user signs in with it.
 * @param props.email - The account's email, from the link.
 * @param props.token - The link's code.
 */
function NewPassword({ email, token }: { email: string; token: string }) {
  const router = useRouter()
  const reset = useResetPassword()
  const [password, setPassword] = useState("")
  const error = reset.error ? errorMessage(reset.error) : null

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    reset.mutate(
      { email, token, password },
      {
        onSuccess: () => {
          toast.success(MESSAGES.passwordChanged)
          void router.navigate({ to: ROUTES.signIn, search: {}, replace: true })
        },
      },
    )
  }

  return (
    <AuthCard title={t("auth.chooseANewPassword")} text={t("auth.forEmail", { email })}>
      <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
        {/* Tells password managers which account the new password belongs to. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordField label={t("auth.newPassword")} value={password} onChange={setPassword} isNew invalid={error !== null} autoFocus />
        <FormEnd error={error} pending={reset.isPending} label={t("auth.saveThePassword")} busy={t("auth.saving")} />
      </form>
      {error && (
        <p className="mt-4 text-center text-sm">
          <Link to={ROUTES.forgotPassword} className="font-medium underline-offset-4 hover:underline">
            {t("auth.sendANewLink")}
          </Link>
        </p>
      )}
      <BackToSignIn />
    </AuthCard>
  )
}
