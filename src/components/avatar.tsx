import { cn } from "cn"

/**
 * A round badge with the first letter of an email (or name), on the two accents' gradient.
 * @param props.name - The email or name to take the letter from.
 * @param props.className - Extra classes (the size, mostly).
 */
export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-teal text-sm font-semibold text-primary-foreground uppercase shadow-soft ring-2 ring-card", className)}
    >
      {name.trim().charAt(0) || "?"}
    </span>
  )
}
