import { useState, type FormEvent } from "react"
import { Link, useLocation, useRouter } from "@tanstack/react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useForgotPassword, useResetPassword } from "@/features/account/api"
import { AuthCard } from "@/features/account/auth-card"
import { EmailField } from "@/features/account/email-field"
import { FormEnd } from "@/features/account/form-end"
import { PasswordField } from "@/features/account/password-field"
import { errorMessage } from "@/lib/api"
import { MESSAGES, ROUTES } from "@/lib/constants"

/** The way back, under both pages. */
function BackToSignIn() {
  return (
    <p className="mt-6 text-center text-sm">
      <Link to={ROUTES.signIn} search={{}} className="font-medium underline-offset-4 hover:underline">
        Back to sign in
      </Link>
    </p>
  )
}

/** Route `/forgot-password`: asks for the email, then says to look in the inbox. */
export function ForgotPasswordPage() {
  const send = useForgotPassword()
  const [email, setEmail] = useState("")
  const error = send.error ? errorMessage(send.error) : null

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    send.mutate(email.trim())
  }

  if (send.isSuccess) {
    return (
      <AuthCard
        title="Check your email"
        text={`If ${send.variables} has an account, we've sent it a link to choose a new password. The link works for an hour.`}
      >
        <Button variant="outline" size="lg" className="mt-6 w-full" onClick={() => send.reset()}>
          Use another email
        </Button>
        <BackToSignIn />
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Forgot your password?" text="Enter your account's email and we'll send you a link to choose a new one.">
      <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
        <EmailField value={email} onChange={setEmail} invalid={error !== null} />
        <FormEnd error={error} pending={send.isPending} label="Send the link" busy="Sending…" />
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
      <AuthCard title="This link is incomplete" text="Open the link from the email again, or ask for a new one.">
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
      <Link to={ROUTES.forgotPassword}>Send a new link</Link>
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
    <AuthCard title="Choose a new password" text={`For ${email}`}>
      <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
        {/* Tells password managers which account the new password belongs to. */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <PasswordField label="New password" value={password} onChange={setPassword} isNew invalid={error !== null} autoFocus />
        <FormEnd error={error} pending={reset.isPending} label="Save the password" busy="Saving…" />
      </form>
      {error && (
        <p className="mt-4 text-center text-sm">
          <Link to={ROUTES.forgotPassword} className="font-medium underline-offset-4 hover:underline">
            Send a new link
          </Link>
        </p>
      )}
      <BackToSignIn />
    </AuthCard>
  )
}
