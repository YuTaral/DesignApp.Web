import { GlobeIcon } from "lucide-react"

import { LanguageFlag } from "@/components/language-flag"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LANGUAGES } from "@/lib/constants"
import { isLanguage, setLanguage, t, useLanguage } from "@/lib/i18n"

/** Header button that opens the list of languages (each named in itself) and switches the whole app to the one picked. */
export function LanguageSwitcher() {
  const language = useLanguage()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label={t("language.change")} data-language-switcher>
          <GlobeIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuRadioGroup
          value={language}
          onValueChange={(value) => {
            if (isLanguage(value)) {
              setLanguage(value)
            }
          }}
        >
          {LANGUAGES.map(({ code, name }) => (
            <DropdownMenuRadioItem key={code} value={code} lang={code} data-language={code}>
              <LanguageFlag code={code} />
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
