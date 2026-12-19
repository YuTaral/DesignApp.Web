# DesignApp design guide

How the web app looks, and the rules that keep every page and dialog consistent. Read this before changing any UI;
follow it for new pages, dialogs and controls. The look: warm stone neutrals, a terracotta accent with a deep-teal second accent, a display serif
for titles, soft cards. Calm and premium, like an interior-design magazine, never busy.

## 1. Tokens (`src/index.css`)

Every color, radius and shadow comes from a token. Never write a hex color or a raw Tailwind palette color
(`blue-500`, `amber-600`, `gray-*`, `bg-white`, `text-black`) in a component.

| Token (Tailwind class) | Use |
|---|---|
| `background` / `foreground` | the page and its text |
| `card`, `popover` | cards; dialogs and menus |
| `primary` / `primary-foreground` | terracotta accent: main buttons, step numbers, links in cards, selected borders |
| `accent` / `accent-foreground` | soft accent fill: icon tiles, selected chips and cards, the home page's closing section |
| `teal` / `teal-foreground`, `teal-soft` / `teal-soft-foreground` | the second accent, for secondary highlights only: the "Design" kind badge, small eyebrow labels, the middle step tile, a wash in the home hero and closing section. Never on main buttons or selected states (those stay terracotta) |
| `muted` / `muted-foreground` | quiet fills; secondary text, hints, captions |
| `destructive` | errors and delete |
| `warning`, `info` | notices (something in front of the camera); the builder's blue "i" (hue 250–269: an e2e check reads it) |
| `border`, `input`, `ring` | lines, field borders, focus rings |

- **Room-type colours:** each room type has a hue (`ROOM_TYPE_HUE` in `constants/enums.ts`). Label one with
  `RoomTypeBadge` (a soft `room-tone` label) or mark a list row with `RoomTypeDot`; never write a room-type colour by hand.
  Use them where a room type is named (gallery badges, the floor's room list, the home strip), not as page colour.
- Light and dark are both defined (`:root` and `.dark`); a new token needs both.
- **Contrast:** text pairs meet WCAG AA (4.5:1) in both themes. The light terracotta is `oklch(0.55 0.15 42)` for
  that (about 5:1 for white on it and for it on the page); don't lighten it. Check a new color pair before using it.
- **Radius:** `rounded-lg` buttons, fields, chips; `rounded-xl` small tiles, option cards, boxes inside a card;
  `rounded-2xl` cards, dialogs, empty states; `rounded-3xl` only hero images and the home page's closing section.
- **Shadow:** `shadow-soft` at rest, `shadow-float` lifted (hover, dialogs, hero). Not `shadow-md`/`shadow-lg`.
- Exceptions that keep hex: the 3D scene's own colors, swatches in `constants.ts`, the loader colors, and the
  3D preview's studio backdrop (`object-preview-view.tsx`, with a `dark:` version).

## 2. Typography

- **Fonts:** Geist (sans) for everything; **Fraunces** (`--font-heading`, a display serif) for `h1`, `h2` and dialog
  titles. `index.css` sets `h1, h2` to the serif globally.
- Small UI headings that happen to be `h1`/`h2` (a toolbar title, a panel section, a product summary) opt out with
  `font-sans tracking-normal`.
- **Scale:**

| Role | Classes |
|---|---|
| Home hero | `text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight`, one phrase in `text-primary italic` |
| Page title | `PageTitle`: `text-3xl sm:text-4xl font-semibold tracking-tight` |
| Section title (home) | `text-2xl`–`text-4xl font-semibold tracking-tight`, serif |
| Card title | `text-lg`/`text-xl font-semibold tracking-tight`, serif |
| Dialog title | `DialogTitle`: `text-xl font-semibold tracking-tight`, serif |
| Step in a dialog | `StepHeading`: `text-sm font-semibold` with a numbered accent circle |
| Body | `text-sm` in cards and dialogs, base on pages; descriptions `text-muted-foreground text-pretty` |
| Eyebrow | `text-sm font-medium text-primary` above a title ("Step 1 of 3"); on the hero, a pill |

- No arbitrary font sizes, except the existing `text-[11px]` labels under view thumbnails.

## 3. Page layout

- Every page: `<Page>` (`src/components/page.tsx`): `max-w-6xl px-4 sm:px-6 py-10 sm:py-14`, the header's width,
  so content lines up with the logo. Narrow content goes in an inner `max-w-*` box, not a narrower page.
- Title block: `<PageTitle eyebrow title description titleRef?>` (max `2xl` wide).
- Exceptions: the builder (`/build/$planId`) and a room's photos fill the window; auth pages center one card
  (`max-w-sm`).
- **My designs** shows 9 cards to a page (3 × 3 on a wide screen) (`?page=`), with Previous, "Page x of y" and Next centred under the grid
  only when there is more than one page.
- **Header** (`app-shell.tsx`, 3.5 rem tall: other layouts count on it): the logo (a gradient tile and a serif
  "Design**App**" with the "App" in the accent), the main pages (`NAV`: Gallery, Builder, My designs) as an icon pill
  group where the active page is a raised card pill with a terracotta icon, account and theme as round ghost buttons. The account is an `Avatar` (the email's first letter on a terracotta-to-teal
  gradient; a guest gets an outline "Sign in" pill); the theme button shows the chosen theme (sun, moon with a star, or
  sun-and-moon for System, each in its own colour), and its menu rows carry the same icon in a small tinted tile. A fine terracotta-to-teal line runs along its
  lower edge and its fill is a light card-to-page gradient. On a phone the pages move into a menu (`PhoneMenu`,
  labeled items, the current one in `text-primary`).
- **Footer:** on every page except the window-filling ones: logo and one line, then three link columns with small
  uppercase headings (the `NAV` pages, About and How it works, Terms and Privacy), the year on a bar below. Links are
  `text-foreground/75` and turn the accent colour with a sliding underline on hover; an accent line runs along its top edge.

## 4. Components

- **Buttons:** `components/ui/button` only. `default` (primary) for the one main action, `outline` for the
  alternative, `ghost` for toolbar and small actions. Main page actions `size="lg"`. Icons with
  `data-icon="inline-start" | "inline-end"`; a forward action ends with `ArrowRightIcon`.
- **Cards:** `rounded-2xl border bg-card shadow-soft`, padding `p-5`/`p-6`. A clickable card lifts:
  `transition-all hover:-translate-y-0.5 hover:shadow-float` (and `disabled:hover:translate-y-0`). An icon in a card
  sits in a tile: `size-11 rounded-xl bg-accent text-accent-foreground` with a `size-5` icon.
- **Choice cards** (the Builder's Room or Floor, and a room's two starts): icon tile, serif title, muted text, then a `text-primary` action line
  with an arrow.
- **Selected state** (chips, option cards, view tiles): `border-primary bg-accent text-accent-foreground`, cards add
  `ring-1 ring-primary`; a picked picture gets a check in a `bg-primary` circle.
- **Fields:** `Input`, `Textarea`, `Label`. Focus rings are always `focus-visible:ring-3 ring-ring/50`.
- **Dropdown fields:** always `NativeSelect` (`components/ui/native-select.tsx`), never a bare `<select>`. It is a real
  select (phones keep their own picker; the e2e passes use `page.select`) with `Input`'s height, border, shadow and
  focus ring, a muted chevron that turns when open, and an ellipsis for long choices. In Chromium (`appearance:
  base-select`, styled in `index.css`) the open list matches the menus: popover panel, `shadow-float`, rounded rows,
  accent hover, a `text-primary` check on the chosen row. Other browsers show their own list.
- **Menus** (`DropdownMenu`: account, theme, phone pages, a card's ⋯ actions): `rounded-xl border bg-popover p-1.5
  shadow-float`, opening 6 px from the trigger; rows `rounded-lg px-2.5 py-2` with a muted icon, accent on focus, a
  `text-primary` check for the chosen radio row, red rows (`variant="destructive"`) for deleting. Menus are for
  actions and settings; a value inside a form is a `NativeSelect`.
- **Account pages** (sign in, sign up, password reset): one `AuthCard` with `EmailField`, `PasswordField` and
  `FormEnd` (`features/account/`). "Continue with Google" is the app's `outline` button, as
  tall as the main one, under an "or" line, with Google's four-color "G" (`GoogleLogo`; their branding rules: keep the
  colors and that wording).
- **Sections that fold:** `FoldToggle` (full-width row, chevron turning) or a `<details>` with the same chevron
  (`list-none`, `group-open:rotate-0`). No bare ▸ markers.
- **Empty, loading, error:** `EmptyState` (`look="framed"` in a list's place, `"page"` for a whole page;
  `tone="error"` for failures, red icon tile and `role="alert"`, with a Try again or a way out). Loading: `Skeleton`
  in the shape of what comes, `SwatchFan` inside buttons, and `LoaderCard` (the `DotLoader`, a neon glow along a bar
  of dots, with what is being waited for) for the app-wide busy card and a screen's own long waits; where the screen
  already says what is happening, the bare `DotLoader`. Error text is `text-destructive`, never muted.
- **Icons:** lucide only, `size-4` in text and buttons, `size-5` in tiles. No emoji.

## 5. Dialogs (`components/ui/dialog.tsx`)

- `DialogContent`: `rounded-2xl`, `shadow-float`, dimmed and blurred backdrop, X at the top right. Padding is the
  `--dialog-pad` variable (6 by default); a dialog that needs less sets `[--dialog-pad:--spacing(3)]` (and
  `sm:[--dialog-pad:--spacing(6)]`) instead of `p-*`.
- `DialogHeader` → serif `DialogTitle` + one or two lines of `DialogDescription`. Keep descriptions short.
- **A dialog that scrolls** (`max-h-[90dvh] overflow-y-auto scroll-pb-20`) uses `<DialogFooter pinned>`: the buttons
  stay at the bottom, edge to edge above a line. Its main action is never below the fold.
- **A dialog with several choices** groups them into numbered steps: `<section className="space-y-3 border-t pt-5">`
  starting with `<StepHeading number={n} hint?>` (Generate photo: 1 Choose the look, 2 Pick the views,
  3 Fine-tune, optional).
- A dialog opens at its top: if it focuses something lower, `focus({ preventScroll: true })`.
- Buttons: Cancel/Back `outline` first, the main action last (right on desktop, top on a phone).

## 5b. Screens beside the builder

A form too big for a dialog is a second page of the builder (`features/products/product-screen.tsx`; today the Upload page and
the Add / Edit object page, both laid out by `components/screen-layout.tsx`, Escape closing the latter): a `ProductNav` bar
under the site header (`Room` and the screen's tab with a cross), and the screen itself slides in from the right over the
builder, which stays mounted (plan, 3D view and marks are kept). Sliding takes `PRODUCTS.slideMs` (500 ms, a fade only with
reduced motion); the hidden page is `inert`. Its footer (Cancel, Add) is sticky at the bottom; on desktop the photo and the
fields sit side by side. Titles are serif `text-xl`, as in a dialog.

Use `EditorSteps` at the top of the options column for products, uploads, walls and ceilings. Keep the preview
mounted, allow direct step selection and keep Add or Save available on every step. Product photo instructions
belong to a placement and stay separate from the public notes on uploaded products.

Wall objects and the fitted kitchen use a wider, sticky desktop 3D preview. Click modules in the preview or strip, Ctrl/Cmd-click to
toggle membership, or use Select multiple on touch screens. Unselect clears the selection. Layout holds the starting layout, material, style, color and size. Units edits the selected modules. Finishes holds worktop and backsplash settings. The Base / Tall switch shows the applicable choices
for the selected modules. Floor, worktop and wall rows fold independently. Each cabinet row has its own handles. Undo in the footer and Ctrl/Cmd+Z restore the last draft edit and its selection.

## 5b2. Legal pages (`/terms`, `/privacy`)

Plain reading pages (`pages/legal-page.tsx`): a narrow column (`max-w-3xl`), the title with the date above it, an opening
paragraph, then headed sections of paragraphs and bullet lists in muted text. Their texts are in `features/legal/` in both
languages; change `LEGAL.updated` when they change. They are linked from the footer's bottom line and under the sign-up form.
`/faq` (How it works) and `/about` use the same page without the date (`features/info/`); all four are linked from the footer's bottom line.
How it works has animated walkthroughs (`features/info/how-to-player.tsx`): real screenshots of the app, a cursor that glides
to each click, a ring on the target, a click ripple, and the next screen fading in; it loops while on screen, has a pause
button and step dots, and starts paused with reduced motion. The pictures are in `public/howto/<language>-<theme>/` and the
cursor's path in `howto-frames.ts`; both are made by `node e2e/howto-capture.mjs` (fake AI, nothing paid) and must be
re-made when the screens they show change. A section with a `story` shows the walkthrough, its `items` being the captions.

## 5c. The floor plan of rooms (`/build?kind=floor`)

**New floor:** "New floor" (the empty state and the tab bar) opens a dialog (`new-floor-dialog.tsx`) like the room builder's
start: the name, a home (1-bedroom, studio, 2-bedroom, family, or empty), one color style for all its rooms (walls, parquet,
tiles for the kitchen, bathroom and laundry) and Suggested layout or Empty. It builds each room in the design, lays them out
touching in rows and opens the floor. A room is on its floor as soon as it is placed, photographed or not; a room with no
photo opens in the Builder when clicked. The colors can be changed by hand under "Customize colors" (collapsed by default); the starting layout is Suggested layout, Doors and windows only (the furniture is dropped) or Empty (no doors either). The homes, styles, door links and floor templates are `FLOOR_HOMES`, `FLOOR_STYLES`, `FLOOR_LINKS` and `FLOOR_PLANS`: each home has a hand-made plan with the hallway in the middle, its far end at the bottom (the front door), rooms that share a door sharing a wall and every window on an outer wall (`floor-starter.ts`); then each room's own door and the windows that now look into another room are removed and a door is put in both rooms of every link, on the shared wall where the furniture leaves room, plus the front door on an outer wall of the entry room (`floor-doors.ts`).

Floors belong to a design (Design → floors → rooms) and need an account: a guest gets a sign-in card. Above the floor
tabs, the design dropdown picks the design; "New design" makes an empty one. A design's page (`/designs/$id?floor=`)
edits its floors in place, with the same tabs, plan and room list as the Builder (`features/floors/floor-section.tsx`),
then shows its rooms as small cards (photo, name, floor). A card, or a click (not a drag) on a room of the plan, opens
the room's photos, 3D view and Edit in a dialog. A new set of photos replaces the old one.

A room is kept only once it has a photo: leaving its builder without one asks first ("Leave without a photo?") and
deletes it; the server clears those left by closing the browser after a day.

Pages under a design start with `Breadcrumbs` (`components/breadcrumbs.tsx`): My designs › design › floor › room, or
Builder for a room in no design. Use it instead of a single Back button. The room builder's trail is `prominent` (text color, underlined), and its floor link goes back to the Builder's floor when the
room was opened from it. The room saves by itself one second after a change; its header shows the state as a chip: green
(`success` token) when saved, grey while saving, red when it failed.

Floors stack in the order of their tabs (the first is the ground floor, a new one goes on top). A staircase (a catalog
object in four styles: straight, L-shaped, U-shaped, spiral) is drawn on its room's plan as treads with a dashed line
and an arrowhead up; on the next floor its footprint is outlined with a dashed line and "Stairs down" (`data-stairwell`).
The floor's Orbit has a second pill, "This floor" / "All floors", which stacks the design's floors by height; each
floor's slab has the stairwell cut out of it (when it lies inside one room).

A normal page, not a window-filling one: floor tabs with a `primary` highlight that slides
(`components/pill-tabs.tsx`), New floor (`primary`), Rename and Delete (`destructive`), which lift on hover, then the plan view beside a card listing the rooms (stacked on a phone), with "Add room" (primary) and "Add a built
room" (outline) at its top, full width. "Add a built room" is a wide dialog: search, the design's rooms and those in no design on the
left, the chosen room on the right as photo or 3D (`RoomViewSwitch`), and a pinned "Add to floor". A chosen room's "View photos" opens its photos and 3D view in a dialog; the
photo page of a room on a floor has "View floor". Rooms are drawn as on a room's plan, without
object names, front marks or handles; each has its name and size across it. Dragging snaps edges to neighbours, leaving one shared
wall; the chosen room has a `primary` outline, overlapping rooms a `destructive` one. The chosen room's Turn, Open room
and Take off floor buttons sit under the list.
A Plan | Orbit switch (`components/mode-toggle.tsx`, as the 3D view's Photo | Orbit) above the plan shows the floor's rooms
together in 3D, a cutaway turned and zoomed like a room's Orbit; it appears once the floor has a room.
Orbit also walks forward and back (Move forward / Move back buttons, the Up and Down arrows; Shift + Up/Down tilts), and "Walk inside the room" (footprints button) puts the view at eye height in the marked room (or where the orbit looks) so the arrows walk, turn and look around in it; Reset view comes back out. Entering Orbit holds the app with the global loader until the 3D scene is built and moves sideways (Move left / Move right buttons, Shift + Left/Right, right-drag or two fingers; it stops at the
floor's edge), and choosing a room in the list marks its footprint on the floor for 2.5 s (a pulsing outline and fill on
an overlay canvas); choosing another room restarts it.

## 5c2. The home page's showcases

After the hero: a **floor showcase** (a starter home seen from above, turning through 12 pictures; drag to turn; home chips and
Build this home, which opens `/build?kind=floor&home=<home>` so the New floor dialog starts on that home), a **plan to photo**
row (the hero's chosen room as plan, 3D and AI photo) and a **color and floor picker** (the real 3D engine, lazy and mounted
only near the screen by `OnScreen`, drawing `features/home/sample-room.json` in the chosen style). The pictures are made from
the real app by `e2e/home-capture.mjs` (light theme, into `public/home`), so they sit on a fixed light card in both themes.

## 5d. The gallery (`/library`)

Open to guests. A toolbar (search field, All / Designs / Rooms tabs, room type and order selects), then a grid of cards
(`aspect-[4/3]` cover, kind and room type badges, title, count and date; the whole card is one link) and a `Pager` of 20
entries a page. Everything the visitor chose lives in the address (`?q=&kind=&roomType=&sort=&page=`). A shared design or room
opens on `PhotoGrid`: small photos, one opens large in a dialog with arrows. The owner's `ShareToggle` (Private / Public)
asks before making something public.

- **Likes:** `VoteButtons` (`features/gallery`) are two pill buttons (thumb up / down with the count) at the foot of each
  card and under the title on a design or room page. A chosen one is filled (like: accent tint, dislike: muted); the
  count shows at once and the same press takes it back. A guest gets a "Sign in" toast. The sort menu has "Most liked".


## 6. Motion

- Subtle only: cards lift 2 px on hover, arrows nudge right, the home sections fade up (motion). Everything respects
  `prefers-reduced-motion` (`index.css` turns it off; use `motion-reduce:` on transitions).
- **Builder view tabs** (Plan, Wall, Ceiling, 3D view: `features/builder/views/view-tabs.tsx`): a highlight slides under
  the chosen tab, and the new view fades in from its tab's side with a short blur (~0.3 s). The view stays mounted
  and the motion starts after the next paint (`afterPaint`), since the 3D scene takes about half a second to build.
- **3D camera modes** (Photo and Orbit): Photo keeps wall and corner framing. Orbit opens a cutaway with a
  token-colored canvas, large rotate and zoom buttons, and Reset view. Its controls and camera do not change
  the photo framing. The Ceiling tab retains its own view. Interactive room views share a soft side light,
  material reflections, and tighter shadows so details stay readable at room scale.
- **Starting layout** uses three adjacent radio choices with the active editor-step colors and a short explanation below.
  The selection slides between options and the explanation fades in unless reduced motion is enabled.
  Empty and Suggested layout offer walls and floor finishes before opening the plan. Automatic asks for dimensions only. The Generate photo dialog always offers the AI
  switch (Development). Without Automatic it has no styling controls: Fake AI saves the chosen 3D views or panorama
  directly, Real AI makes a realistic photo of each, and the footer says what it costs. Automatic opens the dialog on an empty shell with Style first, followed by
  Color palette, views and instructions. Until that dialog is first closed the editor behind it is hidden, and
  Automatic has no step transition, so the floor plan never flashes past. The entry point determines output. Generation requires confirmation.
- **Photos being made** (Generate photo): a progress bar with "n of m ready", a 4:3 stage and a tile per photo
  (`photo-results.tsx`). A photo appears as soon as it is ready, wiped in over its 3D view (`.photo-reveal`); the rest
  show their view with a light sweeping across (`.photo-sweep`) and the `DotLoader`. No buttons until the run has
  failed; when it succeeds the last photo shows briefly, then the photo page opens.
- **Step changes** (Builder, a room: start → design → walls → floor → floor plan) are view transitions, started with
  `changeBuildStep(motion, navigate)` (`features/builder/views/build-motion.ts`; keyframes in `index.css`). Forward slides the
  step out left and the next in from the right with a short blur (~0.4 s, ease-out); Back is the mirror; the last step
  dives into the floor plan while the room outline grows into it. The header, the `BuildProgress` bar (its fills grow)
  and the outline stay in place. A new step flow reuses `changeBuildStep`. Animate the page (`root`) and give a
  `view-transition-name` only to parts nobody clicks: Firefox ignores clicks on named elements while a transition
  plays. An interrupted transition is silently skipped.

## 7. Dark mode

- Everything reads tokens, so it follows. Before finishing, check each changed page and dialog in both themes:
  no light-only backgrounds, no black text or strokes on dark, no white halos.
- The floor plan and wall drawings keep black outlines: they sit on the room's own floor and wall colors.

## 8. Performance and page basics

- **Code splitting:** only the home page is in the first load; every other page is `lazyRouteComponent` in
  `router.tsx`, so the 3D engine (three.js) loads with the builder. A new page is lazy too.
- **Titles:** each route sets its tab title with `head: () => title("…")` ("Page · DesignApp"); `HeadContent` in the
  app shell writes it.
- **Images:** a list or thumbnail `<img>` takes `loading="lazy" decoding="async"`; the page's main picture loads at
  once. A static picture ships as AVIF and WebP in two widths in a `<picture>` with `srcSet`/`sizes`, the JPEG as the
  fallback, `width`/`height` set, and `fetchPriority="high"` when it is the first thing seen (the home hero).

## 8b. Languages (English, Bulgarian)

Every visible text is a message in `src/lib/i18n/en/*.ts` (the source: a flat `as const` object, keys like `area.name`) with its
Bulgarian twin in `bg/*.ts`, typed `Record<keyof typeof en, Message>`: a missing Bulgarian key is a compile error. A message is a string or
`{ one, other }` (plural, chosen by `count`), with `{name}` marks. Read one with `t("key", { name })`; `t` reads the language in use when it
is called, so never freeze a text in a module-level constant: use `localizedNames`, `localizedFields` or `lazyList` (`lib/i18n/localized.ts`),
or a getter. The language is stored under `STORAGE_KEYS.language`, defaults from `navigator.languages`, sets `<html lang>`, and is sent to the
API as `Accept-Language`. `LanguageProvider` remounts the app on a change.

To add a language: add it to `lib/constants/languages.ts`, copy `bg/` to a new folder, and register it in `translate.ts`. Bulgarian text is
longer than English: check labels on a phone (375 px) and use `language-pass` (`node e2e/language-pass.mjs`).
Data that comes from the API (catalog object descriptors in `object-styles.ts` and `catalog-designs.ts`, the gallery's user text) stays as it
is.

## 8c. The blog (`/blog`)

Posts are typed files in `src/features/blog/posts/` (EN and BG text, blocks `h2`, `p`, `tip`, `ul`, links written `[words](/path)`),
registered in `posts.ts`; to publish, add a file and commit it. The list is cards (4:3 showcase picture, topic badge, reading time, serif
title) with topic tabs; a post is a 3xl column with a picture, the text in the reading style of `PostBody`, a call to action card and two
more posts. The home page shows the newest three (`features/home/blog-section.tsx`, loaded lazily, built like the gallery section: teal eyebrow, serif heading, outline button, topic chips).
`vite build` (`vite-plugins/blog-seo.ts`) writes a real HTML page per post in English, `sitemap.xml` and `robots.txt`: set
`SITE_URL` to the site's address. Check with `node e2e/blog-pass.mjs`.

## 9. Checking a UI change

1. `npx tsc -b`, `npx oxlint`, `npx vite build`, and `npx jscpd` on the changed files.
2. Screenshots (Firefox, against the Visual Studio F5 run), every page and dialog, desktop and phone, light and dark:
   `node tools/design-tests/ui-sweep.mjs <out>` (pages, reports sideways overflow) and
   `node tools/design-tests/ui-dialogs.mjs <out>` (dialogs at their top and bottom). Look at them; fix cut-off
   labels, overflow, wrapping and contrast.
3. `npm run e2e`. Keep the `data-*` hooks the passes use when changing markup.

## Blog cards

The posts' cards animate as the gallery's do (`features/blog/animated-post.tsx`): on the home page like the mosaic (the
old cards fade out on a chip change, the new ones rise in one after another), on `/blog` like the gallery page (cards
rise in staggered, shrink away when filtered out and glide to their new places). Reduced motion is respected.

On a phone the builder's catalog is a bottom sheet opened by a floating **Add objects** button (`CatalogAside`); from
`lg` up it is the left column.

## Catalog rows

The builder's object lists (the left panel, Other objects, Uploaded) show one object per line: a 64 px 3D picture of it
on the left (an uploaded product's photo when it has one), then its name at 11 px and its size or category at 10 px. The
pictures are drawn in the browser once a row is on screen (`scene/object-thumbnails.ts`); until then the tile shows the
object's color.

## Redesign

`/redesign` is one page in two steps: the dropzone, then (with `?room=`) a studio: the photo on the left, the choices
in a card on the right (below it on phones) with the Redesign button stuck to the bottom. Room type and style are
`NativeSelect`s: the room type starts empty, the style starts at "Current". The home page's section is laid out like the
builder hero, with one real redesign (`public/showcase/Redesign-*`) in a `DiagonalReveal`: a fine line of light sweeping from the top left to the
bottom right, melting one photo into the other. A result is shown as
`BeforeAfter`, whose line sweeps across once when it arrives; with reduced motion it starts in the middle.
