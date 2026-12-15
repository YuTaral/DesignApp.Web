import { Fragment, useEffect, type ReactNode } from "react"

import { useLanguage } from "@/lib/i18n"
import { router } from "@/router"

/**
 * Draws the app again from the top when the language changes: the texts are read when they are drawn, so this is
 * what makes them all follow (the open page, the data in the cache and the editor's store are kept). The tab titles,
 * which the router sets, are asked for again.
 * @param props.children - The app.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useLanguage()

  useEffect(() => {
    void router.invalidate()
  }, [language])

  return <Fragment key={language}>{children}</Fragment>
}
