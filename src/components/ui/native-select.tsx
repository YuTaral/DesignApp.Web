import * as React from "react"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "cn"

/** Whether the browser can style a select's open list (Chromium's `appearance: base-select`). */
const styledList = typeof CSS !== "undefined" && CSS.supports("appearance", "base-select")

/**
 * A dropdown field: a real `<select>` (phones keep their own picker, tests and forms see a plain select) dressed like
 * `Input`, with a chevron. Where the browser supports `appearance: base-select` (Chromium), its open list is styled
 * like the app's menus too (see `index.css`), and a long choice is cut with an ellipsis before the chevron. Takes the
 * props of the underlying `select`.
 */
function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <span data-slot="native-select-wrapper" className="group/native-select relative block w-full min-w-0">
      <select
        data-slot="native-select"
        className={cn(
          "h-10 w-full min-w-0 cursor-pointer appearance-none truncate rounded-lg border border-input bg-background py-1 pr-9 pl-3 text-base shadow-xs transition-[color,box-shadow,border-color] outline-none sm:text-sm dark:bg-input/30",
          "hover:border-foreground/25 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
          className
        )}
        {...props}
      >
        {styledList && (
          <button type="button" className="flex w-full min-w-0 items-center">
            {React.createElement("selectedcontent", { className: "block min-w-0 truncate" })}
          </button>
        )}
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground transition-transform group-has-[select:open]/native-select:rotate-180"
      />
    </span>
  )
}

export { NativeSelect }
