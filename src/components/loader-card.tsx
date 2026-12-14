import { cn } from "cn"

import { DotLoader } from "@/components/dot-loader"

/**
 * The app's loader: a small card with the dot loader and what is being waited for. The global loading indicator shows
 * it over the page; a screen with its own wait shows it in place.
 * @param props.label - What is being waited for, without the trailing dots.
 * @param props.className - Classes for the card.
 */
export function LoaderCard({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-4 rounded-2xl border bg-card/95 px-8 py-6 text-center shadow-float", className)} data-loader-card>
      <DotLoader label={label} />
      <p className="text-sm font-medium text-muted-foreground">{label}…</p>
    </div>
  )
}
