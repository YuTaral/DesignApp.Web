import { cn } from "cn"

/**
 * The small loading indicator, for buttons and tight spots: three paint swatches (sage, terracotta and ochre) fanning
 * open and shut like a paint fan deck. With reduced motion it rests fanned open.
 * @param props.className - Its size (1em when missing, so it matches the text beside it).
 * @param props.label - What is being waited for, for screen readers; missing when the button's text already says so.
 * @param props.icon - Inside a button, before its text (the button spaces it like an icon).
 */
export function SwatchFan({ className, label, icon }: { className?: string; label?: string; icon?: "inline-start" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("size-[1em] shrink-0", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-icon={icon}
      data-swatch-fan
    >
      <rect className="swatch-fan-card" x="3" y="3" width="6" height="18" rx="1.5" fill="var(--loader-sage)" />
      <rect className="swatch-fan-card" x="3" y="3" width="6" height="18" rx="1.5" fill="var(--loader-terracotta)" />
      <rect className="swatch-fan-card" x="3" y="3" width="6" height="18" rx="1.5" fill="var(--loader-ochre)" />
      <circle cx="6" cy="18" r="1.2" fill="currentColor" opacity="0.6" />
    </svg>
  )
}
