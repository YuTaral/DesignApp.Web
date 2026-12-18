import { GlobeIcon } from "lucide-react"

import { LanguageFlag } from "@/components/language-flag"
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { LANGUAGES } from "@/lib/constants"
import { isLanguage, setLanguage, t, useLanguage } from "@/lib/i18n"

/** The language entry of the account menu: opens the list of languages (each named in itself) and switches the whole app to the one picked. */
export function LanguageMenu() {
  const language = useLanguage()
  const current = LANGUAGES.find(({ code }) => code === language)

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger data-language-switcher>
        <GlobeIcon />
        {t("menu.language")}
        {current && <span className="ml-auto text-xs text-muted-foreground">{current.name}</span>}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-44">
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
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
