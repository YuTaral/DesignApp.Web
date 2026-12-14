import { cn } from "cn"

/** How many dots the loading bar has. */
const DOTS = 8

/**
 * The global loading indicator's picture: a bar of dots that a neon glow runs along, each dot lighting up and fading as
 * it passes. With reduced motion the dots rest, brighter from left to right.
 * @param props.label - What is being waited for, for screen readers.
 * @param props.className - Classes for the bar.
 */
export function DotLoader({ label, className }: { label: string; className?: string }) {
  return (
    <span role="img" aria-label={label} className={cn("dot-loader", className)} data-dot-loader>
      {Array.from({ length: DOTS }, (_, index) => (
        <span key={index} style={{ "--n": index } as React.CSSProperties} />
      ))}
    </span>
  )
}
