import { HeadContent, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router"
import { CircleUserRoundIcon, LayoutGridIcon, LogInIcon, LogOutIcon, MenuIcon, RulerIcon, ImagesIcon, NewspaperIcon, WandSparklesIcon } from "lucide-react"
import { toast } from "sonner"

import { Avatar } from "@/components/avatar"
import { BusyOverlay } from "@/components/busy-overlay"
import { Logo } from "@/components/logo"
import { ScrollTopButton } from "@/components/scroll-top-button"
import { LanguageMenu } from "@/components/language-switcher"
import { ThemeMenu } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAccount, useSignOut } from "@/features/account/api"
import { useScrolledPast } from "@/components/use-scrolled-past"
import { errorMessage } from "@/lib/api"
import { MESSAGES, ROUTES } from "@/lib/constants"
import { t, type MessageKey } from "@/lib/i18n"

/** The main pages, in the header (and its phone menu) and the footer. */
const NAV = [
  { to: ROUTES.library, label: "nav.gallery", icon: ImagesIcon, exact: false },
  { to: ROUTES.build, label: "nav.builder", icon: RulerIcon, exact: false },
  { to: ROUTES.redesign, label: "nav.redesign", icon: WandSparklesIcon, exact: false },
  { to: ROUTES.designs, label: "nav.designs", icon: LayoutGridIcon, exact: false },
  { to: ROUTES.blog, label: "nav.blog", icon: NewspaperIcon, exact: false },
] as const satisfies readonly { to: string; label: MessageKey; icon: unknown; exact: boolean }[]

/** Style of the header links; the active page's link is highlighted. */
const navLinkClass =
  "group flex items-center gap-1.5 rounded-full px-3.5 py-1 text-sm text-muted-foreground transition-all hover:text-foreground data-[status=active]:bg-card data-[status=active]:font-medium data-[status=active]:text-foreground data-[status=active]:shadow-soft"

/** How far (px) the page scrolls before the header gets its shadow. */
const HEADER_SHADOW_AFTER = 8

/**
 * Layout of every page: sticky header with logo, navigation (a menu on a phone), account
 * and theme, then the page, then the footer (not under the builder and the photos, which fill the window).
 */
export function AppShell() {
  const path = useRouterState({ select: (state) => state.location.pathname })
  const fillsWindow = /^\/build\/[^/]+$/.test(path) || /^\/rooms\/[^/]+\/photos$/.test(path)
  const scrolled = useScrolledPast(HEADER_SHADOW_AFTER)

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Each page's title in the browser tab (set on its route). */}
      <HeadContent />
      <header
        data-site-header
        data-scrolled={scrolled}
        className="sticky top-0 z-40 border-b bg-gradient-to-b from-card/90 to-background/80 backdrop-blur-md transition-shadow duration-300 supports-[backdrop-filter]:from-card/70 supports-[backdrop-filter]:to-background/60 data-[scrolled=true]:shadow-soft"
      >
        {/* A fine line in the two accents along the header's lower edge (it sits on the border, so the height is unchanged). */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-primary/0 via-primary/45 to-teal/45" />
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:px-6">
          {/* A flex box rather than an inline link, so the logo sits on the same middle line as the page links. */}
          <Link to={ROUTES.home} className="mr-2 flex items-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-0.5 rounded-full border bg-muted/40 p-0.5 lg:flex" aria-label={t("nav.main")}>
            {NAV.map(({ to, label, icon: Icon, exact }) => (
              <Link key={to} to={to} search={{}} className={navLinkClass} activeOptions={{ exact, includeSearch: false }}>
                <Icon className="size-4 transition-colors group-data-[status=active]:text-primary" aria-hidden />
                {t(label)}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <AccountMenu />
            <PhoneMenu />
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
      {!fillsWindow && <Footer />}
      {!fillsWindow && <ScrollTopButton />}
      <BusyOverlay />
    </div>
  )
}

/** On a phone, the main pages in a menu at the header's right, each with its icon and name. */
function PhoneMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("nav.menu")} data-phone-menu>
          <MenuIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {NAV.map(({ to, label, icon: Icon, exact }) => (
          <DropdownMenuItem key={to} asChild>
            <Link to={to} search={{}} activeOptions={{ exact, includeSearch: false }} activeProps={{ className: "font-medium text-primary" }}>
              <Icon />
              {t(label)}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The year in the footer's copyright line, read once when the app loads. */
const year = new Date().getFullYear()

/** Style of the footer's links: readable at rest, the accent colour with a sliding underline on hover. */
const footerLinkClass =
  "group/link relative w-fit text-sm text-foreground/75 transition-colors hover:text-primary focus-visible:text-primary focus-visible:outline-none after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:after:scale-x-100 focus-visible:after:scale-x-100"

/** The footer's link columns besides the main pages: what DesignApp is, and the legal pages. */
const FOOTER_COLUMNS = [
  {
    heading: "footer.about",
    links: [
      { to: ROUTES.about, label: "nav.about" },
      { to: ROUTES.faq, label: "nav.faq" },
    ],
  },
  {
    heading: "footer.legal",
    links: [
      { to: ROUTES.terms, label: "nav.terms" },
      { to: ROUTES.privacy, label: "nav.privacy" },
    ],
  },
] as const satisfies readonly { heading: MessageKey; links: readonly { to: string; label: MessageKey }[] }[]

/** A footer column: a small heading over a list of links. */
function FooterColumn({ heading, label, children }: { heading: string; label: string; children: React.ReactNode }) {
  return (
    <nav aria-label={label} className="flex flex-col gap-3" data-legal-links>
      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{heading}</p>
      <div className="flex flex-col gap-2.5">{children}</div>
    </nav>
  )
}

/** The bottom of the page: the logo and what the app does, three columns of links (pages, about, legal), and the year. */
function Footer() {
  return (
    <footer className="relative mt-16 border-t bg-gradient-to-b from-card/60 to-card/20">
      {/* The header's accent line, mirrored along the footer's top edge. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-teal/45 via-primary/45 to-primary/0" />
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="col-span-2 max-w-xs space-y-3 md:col-span-1">
          <Logo />
          <p className="text-sm text-pretty text-muted-foreground">{t("footer.tagline")}</p>
        </div>
        <FooterColumn heading={t("footer.explore")} label={t("nav.footer")}>
          {NAV.map(({ to, label }) => (
            <Link key={to} to={to} search={{}} className={footerLinkClass}>
              {t(label)}
            </Link>
          ))}
        </FooterColumn>
        {FOOTER_COLUMNS.map(({ heading, links }) => (
          <FooterColumn key={heading} heading={t(heading)} label={t(heading)}>
            {links.map(({ to, label }) => (
              <Link key={to} to={to} className={footerLinkClass}>
                {t(label)}
              </Link>
            ))}
          </FooterColumn>
        ))}
      </div>
      <div className="border-t">
        <p className="mx-auto w-full max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">© {year} DesignApp</p>
      </div>
    </footer>
  )
}

/**
 * The user icon's menu. A guest sees "Sign in" (coming back to the page they were on); an account sees its email and
 * "My designs" and, last, "Sign out". Both get the language and the theme.
 */
function AccountMenu() {
  const account = useAccount().data
  const signOut = useSignOut()
  const navigate = useNavigate()
  const here = useRouterState({ select: (state) => state.location.href })

  if (!account) {
    return <div className="size-8" aria-hidden />
  }

  const onAuthPage = here.startsWith("/sign-in") || here.startsWith("/sign-up")

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full hover:bg-transparent" aria-label={t("account.account")} data-account-menu>
          {account.signedIn ? (
            <Avatar name={account.email ?? ""} className="transition-transform group-hover/button:scale-105" />
          ) : (
            <CircleUserRoundIcon className="size-5" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {account.signedIn ? (
          <>
            <DropdownMenuLabel className="font-normal">
              <span className="flex items-center gap-2.5">
                <Avatar name={account.email ?? ""} className="size-9" />
                <span className="min-w-0">
                  <span className="block text-xs text-muted-foreground">{t("account.signedInAs")}</span>
                  <span className="block truncate font-medium">{account.email}</span>
                </span>
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to={ROUTES.designs}>
                <LayoutGridIcon />
                {t("nav.designs")}
              </Link>
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem asChild>
            <Link to={ROUTES.signIn} search={onAuthPage ? {} : { redirect: here }} data-menu-sign-in>
              <LogInIcon />
              {t("account.signIn")}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <LanguageMenu />
        <ThemeMenu />
        {account.signedIn && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={signOut.isPending}
              onSelect={() => {
                signOut.mutate(undefined, {
                  onSuccess: () => {
                    toast.success(MESSAGES.signedOut)
                    void navigate({ to: ROUTES.home })
                  },
                  onError: (error) => toast.error(errorMessage(error)),
                })
              }}
            >
              <LogOutIcon />
              {t("account.signOut")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
