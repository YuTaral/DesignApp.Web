import { MoonStarIcon, SunIcon, SunMoonIcon } from "lucide-react"
import { useTheme } from "@/components/theme-provider"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { THEME, type Theme } from "@/lib/constants"

/** The theme menu's entries. */
const options = [
  { value: THEME.light, label: "Light", icon: SunIcon, tile: "bg-accent text-primary", hint: "text-primary" },
  { value: THEME.dark, label: "Dark", icon: MoonStarIcon, tile: "bg-teal-soft text-teal-soft-foreground", hint: "text-teal" },
  { value: THEME.system, label: "System", icon: SunMoonIcon, tile: "bg-muted text-foreground", hint: "text-foreground" },
] as const

/** Header button that shows the chosen theme (a sun, a moon with a star, or both for System) and opens a Light / Dark / System menu. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const chosen = options.find((option) => option.value === theme) ?? options[2]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Change theme">
          {/* Keyed by the choice, so a new one turns in. */}
          <chosen.icon key={chosen.value} className={"motion-safe:animate-in motion-safe:spin-in-45 motion-safe:zoom-in-50 motion-safe:fade-in motion-safe:duration-300 " + chosen.hint} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
          {options.map(({ value, label, icon: Icon, tile }) => (
            <DropdownMenuRadioItem key={value} value={value} className="gap-2.5 py-1.5">
              <span className={"grid size-6 place-items-center rounded-md " + tile}>
                <Icon className="size-3.5" />
              </span>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
