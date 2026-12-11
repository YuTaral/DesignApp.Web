import { cn } from "cn"

/**
 * The global loading indicator's picture: a floor plan sketched line by line (the walls, a partition with a door, a
 * window, a sofa, a table and a rug), which then fills with the accent color and starts again. It loops every 2.6 s, so
 * it suits the short waits of a click. With reduced motion it rests fully drawn and filled.
 * @param props.label - What is being waited for, for screen readers.
 * @param props.className - Its size and color (such as `size-28 text-muted-foreground`); the fill is the accent.
 */
export function BlueprintLoader({ label, className }: { label: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 90" role="img" aria-label={label} className={cn("size-28", className)} fill="none" data-blueprint-loader>
      {/* The rooms' paint, fading in once the lines are drawn. */}
      <rect className="blueprint-fill" x="8" y="8" width="64" height="74" />
      <rect className="blueprint-fill blueprint-fill-b" x="72" y="8" width="40" height="42" />
      <rect className="blueprint-fill blueprint-fill-c" x="72" y="50" width="40" height="32" />
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        {/* The outer walls, thick; then the partitions, with the door's swing. */}
        <path className="blueprint-line" style={{ "--n": 0 } as React.CSSProperties} strokeWidth="2.6" d="M8 8 H112 V82 H8 Z" pathLength={1} />
        <path className="blueprint-line" style={{ "--n": 1 } as React.CSSProperties} strokeWidth="1.8" d="M72 8 V30 M72 40 V82 M72 50 H112" pathLength={1} />
        <path className="blueprint-line" style={{ "--n": 2 } as React.CSSProperties} strokeWidth="1.2" d="M72 30 A10 10 0 0 1 82 40 M72 30 V40" pathLength={1} />
        {/* A window in the top wall. */}
        <path className="blueprint-line" style={{ "--n": 3 } as React.CSSProperties} strokeWidth="1.2" d="M26 8 V4 M46 8 V4 M26 6 H46" pathLength={1} />
        {/* What's in the big room: a sofa, a rug, a round table. */}
        <path className="blueprint-line" style={{ "--n": 4 } as React.CSSProperties} strokeWidth="1.4" d="M16 62 V74 H40 V62 Z M16 67 H40" pathLength={1} />
        <path className="blueprint-line" style={{ "--n": 5 } as React.CSSProperties} strokeWidth="1" strokeDasharray="0" d="M24 28 H58 V52 H24 Z" pathLength={1} />
        <circle className="blueprint-line" style={{ "--n": 6 } as React.CSSProperties} strokeWidth="1.4" cx="41" cy="40" r="6" pathLength={1} />
        {/* The small rooms: a bed and a basin. */}
        <path className="blueprint-line" style={{ "--n": 7 } as React.CSSProperties} strokeWidth="1.4" d="M80 16 H104 V40 H80 Z M80 24 H104" pathLength={1} />
        <path className="blueprint-line" style={{ "--n": 8 } as React.CSSProperties} strokeWidth="1.4" d="M82 58 H98 V74 H82 Z" pathLength={1} />
      </g>
    </svg>
  )
}
