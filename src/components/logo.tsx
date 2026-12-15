import { cn } from "cn"

/**
 * The DesignApp mark and name.
 * @param props.className - Extra classes for the wrapper.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 drop-shadow-sm">
        <defs>
          <linearGradient id="logo-tile" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "var(--primary)" }} />
            <stop offset="1" style={{ stopColor: "color-mix(in oklch, var(--primary) 62%, var(--teal))" }} />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#logo-tile)" />
        <path
          d="M7 16V10.5L12 7l5 3.5V16a1 1 0 0 1-1 1h-2.5v-3.5h-3V17H8a1 1 0 0 1-1-1Z"
          className="fill-primary-foreground"
        />
      </svg>
      <span className="font-heading text-lg max-[360px]:sr-only">
        Design<span className="text-primary">App</span>
      </span>
    </span>
  )
}
