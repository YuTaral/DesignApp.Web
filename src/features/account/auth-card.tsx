import type { ReactNode } from "react"

/**
 * The centered card of the account pages (sign in, sign up, password reset).
 * @param props.title - The card's heading.
 * @param props.text - A line under it.
 * @param props.children - The form or the next step.
 * @param props.enter - How the card comes in when the page opens: `forward` (turning in from the right, for sign up),
 * `back` (from the left, for sign in); none for the password pages.
 */
export function AuthCard({ title, text, children, enter }: { title: string; text: ReactNode; children: ReactNode; enter?: "forward" | "back" }) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center overflow-x-clip px-4 py-12">
      <div className={`rounded-2xl border bg-card p-6 shadow-soft sm:p-8${enter ? " auth-enter" : ""}`} data-enter={enter} data-auth-card>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-pretty wrap-anywhere text-muted-foreground">{text}</p>
        {children}
      </div>
    </div>
  )
}
