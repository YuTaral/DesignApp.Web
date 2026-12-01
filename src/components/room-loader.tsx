import { useId } from "react"
import { cn } from "cn"

/**
 * The loading indicator for the AI's longer waits (reading a room, making a photo, changing one): a room in
 * perspective draws itself line by line, then its back wall is painted with a roller, sage, terracotta, ochre and slate
 * in turn. With reduced motion it rests fully drawn. The lines take the text color, so it suits light and dark.
 * @param props.label - What is being waited for, for screen readers.
 * @param props.className - Its size and color (such as `size-24 text-muted-foreground`).
 */
export function RoomLoader({ label, className }: { label: string; className?: string }) {
  // useId gives colons, which a url(#...) reference can't hold.
  const id = useId().replace(/[^a-zA-Z0-9-]/g, "")
  const [clip, edges] = [`${id}-frame`, `${id}-edges`]

  return (
    <svg viewBox="0 0 120 90" role="img" aria-label={label} className={cn("size-24", className)} fill="none" data-room-loader>
      {/* Everything stays inside the frame: the corner lines and their round ends would poke past its rounded corners. */}
      <clipPath id={clip}>
        <rect x="4" y="4" width="112" height="82" rx="6" />
      </clipPath>
      {/* The corner lines stop at the back wall too: their ends would poke into it. */}
      <mask id={edges}>
        <rect x="4" y="4" width="112" height="82" rx="6" fill="white" />
        <rect x="34" y="22" width="52" height="40" fill="black" />
      </mask>
      {/* The paint: the back wall rolled up from the floor, and a wash on the floor. */}
      <rect className="room-loader-wall" x="34" y="22" width="52" height="40" />
      <polygon className="room-loader-floor" points="34,62 86,62 116,86 4,86" clipPath={`url(#${clip})`} />
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" clipPath={`url(#${clip})`}>
        {/* The room: the back wall, then the edges where the walls, floor and ceiling meet. */}
        <rect className="room-loader-line" x="34" y="22" width="52" height="40" pathLength={1} />
        <path className="room-loader-line" d="M4 4 L34 22 M116 4 L86 22" pathLength={1} mask={`url(#${edges})`} />
        <path className="room-loader-line" d="M4 86 L34 62 M116 86 L86 62" pathLength={1} mask={`url(#${edges})`} />
        {/* What's in it: a window, a sofa and a pendant lamp. */}
        <path className="room-loader-detail" d="M64 28 h16 v16 h-16 Z M72 28 v16 M64 36 h16" pathLength={1} />
        <path className="room-loader-detail" d="M40 62 v-8 a2 2 0 0 1 2 -2 h20 a2 2 0 0 1 2 2 v8 M40 57 h24" pathLength={1} />
        <path className="room-loader-detail" d="M56 4 v10 M50 20 a6 6 0 0 1 12 0 Z" pathLength={1} />
      </g>
      {/* The frame, outside the clip so its own stroke isn't cut in half. */}
      <rect className="room-loader-line" x="4" y="4" width="112" height="82" rx="6" pathLength={1} stroke="currentColor" strokeWidth="1.6" opacity="0.35" />
      {/* The roller, travelling up the wall with the paint. */}
      <g className="room-loader-roller" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <rect x="88" y="56" width="10" height="5" rx="2" fill="currentColor" fillOpacity="0.2" />
        <path d="M98 58.5 h3 v6 h-5 v6" />
      </g>
    </svg>
  )
}
