import { useState, type FormEvent } from "react"
import { getRouteApi, Link, useRouter } from "@tanstack/react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useAccount, useSignIn, useSignOut, useSignUp } from "@/features/account/api"
import { AuthCard } from "@/features/account/auth-card"
import { EmailField } from "@/features/account/email-field"
import { FormEnd } from "@/features/account/form-end"
import { GoogleButton } from "@/features/account/google-button"
import { PasswordField } from "@/features/account/password-field"
import { errorMessage } from "@/lib/api"
import { safeRedirect } from "@/lib/redirect"
import { ROUTES } from "@/lib/constants"
import { t } from "@/lib/i18n"

/** The routes' search parameters (`?redirect=`). */
const signInRoute = getRouteApi("/sign-in")
const signUpRoute = getRouteApi("/sign-up")

/** Route `/sign-in`. */
export function SignInPage() {
  return <AuthPage mode="sign-in" redirect={signInRoute.useSearch().redirect} />
}

/** Route `/sign-up`. */
export function SignUpPage() {
  return <AuthPage mode="sign-up" redirect={signUpRoute.useSearch().redirect} />
}

/**
 * The form, or, for someone already signed in (an old link, the back button), who they are and
 * where to go next.
 * @param props.mode - Sign in or sign up.
 * @param props.redirect - Where to go afterwards.
 */
function AuthPage({ mode, redirect }: { mode: "sign-in" | "sign-up"; redirect?: string }) {
  const account = useAccount().data
  const signOut = useSignOut()
  // Once the form succeeds the account is signed in too; the form then moves on by itself.
  const [submitted, setSubmitted] = useState(false)

  if (account?.signedIn && !submitted) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border bg-card p-6 text-center shadow-soft sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight">{t("auth.signedIn")}</h1>
          <p className="mt-1 truncate text-sm text-muted-foreground">{t("auth.signedInAs", { email: account.email ?? "" })}</p>
          <div className="mt-6 grid gap-2">
            <Button size="lg" asChild>
              <Link to={safeRedirect(redirect)}>{t("auth.continue")}</Link>
            </Button>
            <Button variant="ghost" once disabled={signOut.isPending} onClick={() => signOut.mutate()}>
              {t("auth.useAnotherAccount")}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return <AuthForm mode={mode} redirect={redirect} onSubmitted={() => setSubmitted(true)} />
}

/** The texts of each mode. */
const copy = {
  "sign-in": {
    title: "auth.welcomeBack",
    text: "auth.welcomeText",
    submit: "account.signIn",
    busy: "auth.signingIn",
    done: "auth.signedInDone",
    switchText: "auth.newToApp",
    switchLink: "title.signUp",
  },
  "sign-up": {
    title: "auth.createYourAccount",
    text: "auth.createText",
    submit: "auth.createAccount",
    busy: "auth.creatingAccount",
    done: "auth.accountCreated",
    switchText: "auth.haveAccount",
    switchLink: "account.signIn",
  },
} as const

/**
 * The email and password form for signing in or up. On success it goes back to where the user
 * came from (the `redirect` search parameter), or home.
 * @param props.mode - Sign in or sign up.
 * @param props.redirect - Where to go afterwards.
 * @param props.onSubmitted - Called when the form is sent.
 */
function AuthForm({ mode, redirect, onSubmitted }: { mode: "sign-in" | "sign-up"; redirect?: string; onSubmitted: () => void }) {
  const router = useRouter()
  const signIn = useSignIn()
  const signUp = useSignUp()
  const submit = mode === "sign-in" ? signIn : signUp
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  // A new account needs the terms accepted first; signing in does not.
  const [agreed, setAgreed] = useState(false)
  const needsTerms = mode === "sign-up" && !agreed
  const text = copy[mode]
  const error = submit.error ? errorMessage(submit.error) : null

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmitted()
    submit.mutate(
      { email: email.trim(), password },
      {
        onSuccess: () => {
          toast.success(t(text.done))
          router.history.push(safeRedirect(redirect))
        },
      },
    )
  }

  return (
    <AuthCard title={t(text.title)} text={t(text.text)} enter={mode === "sign-up" ? "forward" : "back"}>
      <form className="mt-6 space-y-4" onSubmit={onSubmit} noValidate>
        <EmailField value={email} onChange={setEmail} invalid={error !== null} />
        <PasswordField label={t("auth.password")} value={password} onChange={setPassword} isNew={mode === "sign-up"} invalid={error !== null} />
        {mode === "sign-in" && (
          <p className="-mt-2 text-right text-sm">
            <Link to={ROUTES.forgotPassword} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              {t("auth.forgotPassword")}
            </Link>
          </p>
        )}
        {mode === "sign-up" && (
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-pretty text-muted-foreground" data-sign-up-terms>
            <input
              type="checkbox"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              data-agree-terms
            />
            <span>
              {t("auth.agreeStart")}{" "}
              <Link to={ROUTES.terms} target="_blank" className="font-medium text-foreground underline underline-offset-4">
                {t("nav.terms")}
              </Link>{" "}
              {t("auth.agreeAnd")}{" "}
              <Link to={ROUTES.privacy} target="_blank" className="font-medium text-foreground underline underline-offset-4">
                {t("nav.privacy")}
              </Link>
              .
            </span>
          </label>
        )}
        <FormEnd error={error} pending={submit.isPending} label={t(text.submit)} busy={t(text.busy)} disabled={needsTerms} />
      </form>

      <GoogleButton redirect={redirect} done={t(text.done)} onSubmitted={onSubmitted} disabled={needsTerms} />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t(text.switchText)}{" "}
        <Link
          to={mode === "sign-in" ? "/sign-up" : "/sign-in"}
          search={redirect ? { redirect } : {}}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t(text.switchLink)}
        </Link>
      </p>
    </AuthCard>
  )
}
