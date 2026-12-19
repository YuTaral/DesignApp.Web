import { createRootRoute, createRoute, createRouter, Link, lazyRouteComponent, redirect } from "@tanstack/react-router"
import { AlertTriangleIcon, HomeIcon, MapPinOffIcon, RotateCwIcon } from "lucide-react"

import { AppShell } from "@/components/app-shell"
import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"
import { HomePage } from "@/pages/home-page"
import { LegalPage } from "@/pages/legal-page"
import { ABOUT } from "@/features/info/about"
import { FAQ } from "@/features/info/faq"
import { PRIVACY } from "@/features/legal/privacy"
import { TERMS } from "@/features/legal/terms"
import { BUILD_KIND, BUILD_STEP, FLOOR_HOMES, type FloorHome, GALLERY, GALLERY_KIND, GALLERY_SORT, LAYOUT, isEnumValue, MESSAGES, PHOTO_STYLE, ROOM_TYPE, ROUTES } from "@/lib/constants"
import type { GalleryFilters } from "@/features/gallery/api"
import type { RedesignPrefill } from "@/features/redesign/choices"
import { articleJsonLd, BLOG_SEO, postImageUrl } from "@/features/blog/seo"
import { findPost } from "@/features/blog/posts"
import { isBlogTopic, type BlogPost } from "@/features/blog/types"
import { getLanguage, t, type MessageKey } from "@/lib/i18n"

/** The site's name, after each page's own name in the browser tab. */
const SITE = "DesignApp"

/**
 * A page's tab title: its name, then the site's.
 * @param page - The page's name.
 */
const title = (page: MessageKey) => ({ meta: [{ title: `${t(page)} · ${SITE}` }] })

/**
 * A blog post's tab title, description, canonical address, sharing tags and structured data, in the language in use.
 * @param post - The post, or none for an address that has no post.
 */
function postHead(post: BlogPost | undefined) {
  if (!post) {
    return { meta: [{ title: `${t("blog.notFoundTitle")} · ${SITE}` }] }
  }

  const text = post[getLanguage()]
  const url = `${window.location.origin}${BLOG_SEO.path}/${post.slug}`

  return {
    meta: [
      { title: `${text.title} · ${SITE}` },
      { name: "description", content: text.description },
      { property: "og:type", content: "article" },
      { property: "og:title", content: text.title },
      { property: "og:description", content: text.description },
      { property: "og:url", content: url },
      { property: "og:image", content: postImageUrl(window.location.origin, post) },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(articleJsonLd(post, text, getLanguage(), window.location.origin)) }],
  }
}

/** Set once the browser starts leaving the app (another address typed, a reload): see `whileHere`. */
let leaving = false

window.addEventListener("beforeunload", () => {
  leaving = true
})
window.addEventListener("pageshow", () => {
  leaving = false
})

/**
 * Loads a page's code, unless the browser is leaving: leaving cancels the download, which the router would take for a
 * failed one and answer by reloading the page, cancelling where the visitor was going. Then it just never finishes.
 * @param load - Imports the page's module.
 */
const whileHere = <T,>(load: () => Promise<T>) => () => {
  return load().catch((error: unknown) => (leaving ? new Promise<T>(() => undefined) : Promise.reject(error)))
}

/**
 * The pages but the home page load their code when first opened (or when a link to them is hovered), so the home page
 * doesn't wait for the 3D builder and the photo viewer.
 */
const BuildPage = lazyRouteComponent(whileHere(() => import("@/pages/build-page")), "BuildPage")
const PlanPage = lazyRouteComponent(whileHere(() => import("@/pages/plan-page")), "PlanPage")
const PhotosPage = lazyRouteComponent(whileHere(() => import("@/pages/photos-page")), "PhotosPage")
const SignInPage = lazyRouteComponent(whileHere(() => import("@/pages/auth-page")), "SignInPage")
const SignUpPage = lazyRouteComponent(whileHere(() => import("@/pages/auth-page")), "SignUpPage")
const ForgotPasswordPage = lazyRouteComponent(whileHere(() => import("@/pages/password-pages")), "ForgotPasswordPage")
const ResetPasswordPage = lazyRouteComponent(whileHere(() => import("@/pages/password-pages")), "ResetPasswordPage")
const RedesignPage = lazyRouteComponent(whileHere(() => import("@/pages/redesign-page")), "RedesignPage")
const DesignsPage = lazyRouteComponent(whileHere(() => import("@/pages/designs-page")), "DesignsPage")
const DesignPage = lazyRouteComponent(whileHere(() => import("@/pages/design-page")), "DesignPage")
const GalleryPage = lazyRouteComponent(whileHere(() => import("@/pages/gallery-page")), "GalleryPage")
const GalleryDesignPage = lazyRouteComponent(whileHere(() => import("@/pages/gallery-design-page")), "GalleryDesignPage")
const GalleryRoomPage = lazyRouteComponent(whileHere(() => import("@/pages/gallery-room-page")), "GalleryRoomPage")
const BlogPage = lazyRouteComponent(whileHere(() => import("@/pages/blog-page")), "BlogPage")
const BlogPostPage = lazyRouteComponent(whileHere(() => import("@/pages/blog-post-page")), "BlogPostPage")

/** A page that failed to load (its code or a render error): says so, with a reload, inside the app shell. */
function PageFailed() {
  return (
    <EmptyState
      look="page"
      tone="error"
      icon={AlertTriangleIcon}
      title={MESSAGES.pageFailed}
      text={MESSAGES.pageFailedHint}
      action={
        <Button size="lg" onClick={() => window.location.reload()}>
          <RotateCwIcon data-icon="inline-start" />
          {t("common.reload")}
        </Button>
      }
    />
  )
}

/** An address the app has no page for: says so, with a way home, inside the app shell. */
function PageMissing() {
  return (
    <EmptyState
      look="page"
      icon={MapPinOffIcon}
      title={t("common.pageMissing")}
      text={t("common.pageMissingText")}
      action={
        <Button size="lg" asChild>
          <Link to={ROUTES.home} data-page-missing-home>
            <HomeIcon data-icon="inline-start" />
            {t("common.backHome")}
          </Link>
        </Button>
      }
    />
  )
}

/** The root route: every page renders inside the app shell (header + main), titled "DesignApp" unless it has its own. */
const rootRoute = createRootRoute({ component: AppShell, head: () => ({ meta: [{ title: `${SITE} — ${t("title.site")}` }, { name: "description", content: t("footer.tagline") }] }) })

/**
 * Reads an optional text search parameter.
 * @param value - The parameter as parsed from the URL.
 */
const optionalText = (value: unknown) => (typeof value === "string" && value.length > 0 ? value : undefined)

/** `/sign-in` and `/sign-up` take `?redirect=` (where to go afterwards). */
const authSearch = (search: Record<string, unknown>) => ({ redirect: optionalText(search.redirect) })

const signInRoute = createRoute({ getParentRoute: () => rootRoute, path: ROUTES.signIn, validateSearch: authSearch, head: () => title("title.signIn"), component: SignInPage })

const signUpRoute = createRoute({ getParentRoute: () => rootRoute, path: ROUTES.signUp, validateSearch: authSearch, head: () => title("title.signUp"), component: SignUpPage })

/**
 * The pages: `/` home, `/rooms/$roomId` (the old
 * editor's address) leads to the room's photos, `/designs` the account's designs, `/rooms/$roomId/photos` a room's
 * photos, `/designs/$designId` one design, `/library` the gallery, `/build` and `/build/$planId` the room builder (walls, then the floor plan), sign in / sign up, and
 * the password reset pages.
 */
const routeTree = rootRoute.addChildren([
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.home,
    component: HomePage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.room,
    beforeLoad: ({ params }) => {
      throw redirect({ to: ROUTES.photos, params: { roomId: params.roomId }, replace: true })
    },
  }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.photos, head: () => title("title.photos"), component: PhotosPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.designs,
    // ?page= is the page of designs shown, so Back from a design returns to it.
    validateSearch: (search: Record<string, unknown>): { page?: number } => {
      const page = Number(search.page)

      return { page: Number.isInteger(page) && page > 1 ? page : undefined }
    },
    head: () => title("title.designs"),
    component: DesignsPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.design,
    // ?floor= is the floor shown.
    validateSearch: (search: Record<string, unknown>): { floor?: string } => ({ floor: optionalText(search.floor) }),
    head: () => title("title.design"),
    component: DesignPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.blog,
    // ?topic= is the topic shown and ?page= the page, so a link to either works.
    validateSearch: (search: Record<string, unknown>): { topic?: BlogPost["topic"]; page?: number } => ({
      topic: isBlogTopic(search.topic) ? search.topic : undefined,
      page: Number.isInteger(Number(search.page)) && Number(search.page) > 1 ? Number(search.page) : undefined,
    }),
    head: () => ({ meta: [{ title: `${t("title.blog")} · ${SITE}` }, { name: "description", content: BLOG_SEO.listDescription }] }),
    component: BlogPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.blogPost,
    head: ({ params }) => postHead(findPost(params.slug)),
    component: BlogPostPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.library,
    // The gallery's search text, filters, order and page, all in the address.
    validateSearch: (search: Record<string, unknown>): GalleryFilters => {
      const page = Number(search.page)

      return {
        q: optionalText(search.q)?.slice(0, GALLERY.maxSearch),
        kind: isEnumValue(GALLERY_KIND, search.kind) ? search.kind : undefined,
        roomType: isEnumValue(ROOM_TYPE, search.roomType) ? search.roomType : undefined,
        sort: isEnumValue(GALLERY_SORT, search.sort) && search.sort !== GALLERY_SORT.Newest ? search.sort : undefined,
        page: Number.isInteger(page) && page > 1 ? page : undefined,
      }
    },
    head: () => title("title.gallery"),
    component: GalleryPage,
  }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.libraryDesign, head: () => title("title.gallery"), component: GalleryDesignPage }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.libraryRoom, head: () => title("title.gallery"), component: GalleryRoomPage }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.build,
    // ?kind= is a room or a floor (none: choose one), ?floor= the floor shown, or the one a new room goes on, ?home= the
    // starter home a new floor is offered first (from the home page).
    // ?step= is the step after the start (design, walls or floor), so Back goes back a step; ?design= the design the room
    // is added to, or ?newDesign= (and ?newDescription=) the new design it goes into, made with its first photo.
    validateSearch: (search: Record<string, unknown>) => ({
      kind: isEnumValue(BUILD_KIND, search.kind) ? search.kind : undefined,
      floor: optionalText(search.floor),
      home: typeof search.home === "string" && search.home in FLOOR_HOMES ? (search.home as FloorHome) : undefined,
      roomType: isEnumValue(ROOM_TYPE, search.roomType) ? search.roomType : undefined,
      layout: isEnumValue(LAYOUT, search.layout) ? search.layout : undefined,
      step: isEnumValue(BUILD_STEP, search.step) ? search.step : undefined,
      design: optionalText(search.design),
      newDesign: optionalText(search.newDesign),
      newDescription: optionalText(search.newDescription),
    }),
    head: () => title("title.builder"),
    component: BuildPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.plan,
    // ?floor= is the floor the room was opened from: saving the changes goes back to it.
    validateSearch: (search: Record<string, unknown>): { automatic?: boolean; floor?: string } => ({
      automatic: search.automatic === true || undefined,
      floor: optionalText(search.floor),
    }),
    head: () => title("title.roomBuilder"),
    component: PlanPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.redesign,
    // ?room= is the uploaded photo's room; none is the page to add one. A library photo's restyle adds its room type,
    // style and colors, to start the choices with.
    validateSearch: (search: Record<string, unknown>): { room?: string } & RedesignPrefill => ({
      room: optionalText(search.room),
      roomType: isEnumValue(ROOM_TYPE, search.roomType) ? search.roomType : undefined,
      style: isEnumValue(PHOTO_STYLE, search.style) && search.style !== PHOTO_STYLE.AsBuilt ? search.style : undefined,
      colors: typeof search.colors === "string" && GALLERY.palettePattern.test(search.colors) ? search.colors : undefined,
    }),
    head: () => title("title.redesign"),
    component: RedesignPage,
  }),
  signInRoute,
  signUpRoute,
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.faq, head: () => title("title.faq"), component: () => <LegalPage texts={FAQ} name="faq" dated={false} /> }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.about, head: () => title("title.about"), component: () => <LegalPage texts={ABOUT} name="about" dated={false} /> }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.terms, head: () => title("title.terms"), component: () => <LegalPage texts={TERMS} name="terms" /> }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.privacy, head: () => title("title.privacy"), component: () => <LegalPage texts={PRIVACY} name="privacy" /> }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.forgotPassword, head: () => title("title.forgotPassword"), component: ForgotPasswordPage }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.resetPassword, head: () => title("title.newPassword"), component: ResetPasswordPage }),
])

/** The app's router. Links preload their page's code on hover (`defaultPreload: "intent"`); a page that fails shows `PageFailed`. */
export const router = createRouter({ routeTree, defaultPreload: "intent", defaultErrorComponent: PageFailed, defaultNotFoundComponent: PageMissing })

declare module "@tanstack/react-router" {
  /** Registers the router's type so links and params are type-checked. */
  interface Register {
    router: typeof router
  }
}
