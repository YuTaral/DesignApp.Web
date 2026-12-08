import type { ReactNode } from "react"

/**
 * The centered card of the account pages (sign in, sign up, password reset).
 * @param props.title - The card's heading.
 * @param props.text - A line under it.
 * @param props.children - The form or the next step.
 */
export function AuthCard({ title, text, children }: { title: string; text: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-pretty wrap-anywhere text-muted-foreground">{text}</p>
        {children}
      </div>
    </div>
  )
}
