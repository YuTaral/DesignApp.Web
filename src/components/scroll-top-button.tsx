import { ArrowUpIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useScrolledPast } from "@/components/use-scrolled-past"
import { t } from "@/lib/i18n"

/** How far (px) the page must scroll before the button shows. */
const SHOW_AFTER = 700

/** A round button at the bottom right that scrolls back to the top; it shows once the page is scrolled well down. */
export function ScrollTopButton() {
  const visible = useScrolledPast(SHOW_AFTER)
  const scrollToTop = () => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" })
  }

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={t("common.backToTop")}
      tabIndex={visible ? 0 : -1}
      data-scroll-top
      aria-hidden={!visible}
      data-visible={visible}
      onClick={scrollToTop}
      className="fixed right-4 bottom-4 z-30 size-11 rounded-full bg-card/90 shadow-float backdrop-blur transition-all duration-300 data-[visible=false]:pointer-events-none data-[visible=false]:translate-y-3 data-[visible=false]:opacity-0 sm:right-6 sm:bottom-6 motion-reduce:transition-none"
    >
      <ArrowUpIcon />
    </Button>
  )
}
