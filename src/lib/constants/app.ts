/** The app's general values: API paths, routes, query and storage keys, limits, timings, the theme, products, swatches and the messages it shows. */

import { localizedNames } from "@/lib/i18n/localized"
import { t } from "@/lib/i18n/language"
import { LANGUAGE_STORAGE_KEY } from "./languages"
import { GALLERY_KIND, ITEM_SHAPE, type GalleryKind } from "./enums"

/** API paths. The Vite dev server forwards /api to the API. */
export const API = {
  account: "/api/account",
  signUp: "/api/account/sign-up",
  signIn: "/api/account/sign-in",
  signOut: "/api/account/sign-out",
  accountOptions: "/api/account/options",
  googleSignIn: "/api/account/google",
  forgotPassword: "/api/account/forgot-password",
  resetPassword: "/api/account/reset-password",
  ai: "/api/ai",
  designs: "/api/designs",
  design: (id: string) => `/api/designs/${id}`,
  floors: "/api/floors",
  floor: (id: string) => `/api/floors/${id}`,
  floorRooms: (floorId: string) => `/api/floors/${floorId}/rooms`,
  designRooms: (designId: string) => `/api/designs/${designId}/rooms`,
  designRoom: (designId: string, roomId: string) => `/api/designs/${designId}/rooms/${roomId}`,
  rooms: "/api/rooms",
  room: (id: string) => `/api/rooms/${id}`,
  roomTakes: (id: string) => `/api/rooms/${id}/takes`,
  roomTakeChange: (id: string, takeId: string) => `/api/rooms/${id}/takes/${takeId}/change`,
  roomTakeChoice: (id: string, takeId: string) => `/api/rooms/${id}/takes/${takeId}/choose`,
  /** Writes a photo's description (PUT { note }). */
  roomTakeNote: (id: string, takeId: string) => `/api/rooms/${id}/takes/${takeId}/note`,
  roomTake: (id: string, takeId: string) => `/api/rooms/${id}/takes/${takeId}`,
  roomPlanDesign: (id: string) => `/api/rooms/${id}/plan-design`,
  roomRedesign: (id: string) => `/api/rooms/${id}/redesign`,
  palettes: "/api/palettes",
  builderCatalog: (roomType: string) => `/api/builder/catalog/${roomType}`,
  plans: "/api/plans",
  plan: (id: string) => `/api/plans/${id}`,
  planRooms: (id: string) => `/api/plans/${id}/rooms`,
  planDescribe: (id: string) => `/api/plans/${id}/describe`,
  /** The products users shared from their photos. */
  products: "/api/products",
  product: (id: string) => `/api/products/${id}`,
  planGenerate: (id: string) => `/api/plans/${id}/generate`,
  /** A plan's 360° photo, made as a new room. */
  planPanorama: (id: string) => `/api/plans/${id}/panorama`,
  /** A view of a room's 360° photo, saved as one of its photos. */
  roomPanoramaViews: (id: string) => `/api/rooms/${id}/panorama/views`,
  /** The public gallery's list (queries: q, kind, roomType, sort, page). */
  gallery: "/api/gallery",
  galleryDesign: (id: string) => `/api/gallery/designs/${id}`,
  galleryRoom: (id: string) => `/api/gallery/rooms/${id}`,
  /** A photo address only the room's owner can open, with the room's id and the rest of the path. */
  ownRoomPhoto: /^\/api\/rooms\/([^/]+)(\/.*)$/,
  /** The blog posts the signed-in user has read (GET), and one post's mark (PUT { read }). */
  blogReads: "/api/blog/reads",
  blogRead: (slug: string) => `/api/blog/reads/${encodeURIComponent(slug)}`,
  /** The likes and dislikes of every post that has a vote (GET, open to guests), and one post's vote (PUT { vote }). */
  blogVotes: "/api/blog/votes",
  blogVote: (slug: string) => `/api/blog/votes/${encodeURIComponent(slug)}`,
  /** Likes or dislikes a public design or room (PUT { vote }). */
  galleryVote: (kind: GalleryKind, id: string) => `/api/gallery/${kind === GALLERY_KIND.Design ? "designs" : "rooms"}/${id}/vote`,
  /** Makes a design public or private. */
  designPublic: (id: string) => `/api/designs/${id}/public`,
  /** Makes a room's photos public or private. */
  roomPublic: (id: string) => `/api/rooms/${id}/public`,
} as const

/** The upload form's field names. */
export const UPLOAD_FIELDS = { photo: "photo", ai: "ai" } as const

/** HTTP statuses the app reacts to. */
export const HTTP_STATUS = {
  network: 0,
  created: 201,
  noContent: 204,
  notFound: 404,
  tooLarge: 413,
  tooManyRequests: 429,
  serverError: 500,
  badGateway: 502,
  unavailable: 503,
  gatewayTimeout: 504,
} as const

/** Google's sign-in library, which opens its account window. Loaded only on the sign-in and sign-up pages. */
export const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client"

/** The app's pages. */
export const ROUTES = {
  home: "/",
  room: "/rooms/$roomId",
  photos: "/rooms/$roomId/photos",
  /** Redesigning a photo of a real room (`?room=` once it is uploaded). */
  redesign: "/redesign",
  designs: "/designs",
  design: "/designs/$designId",
  /** The public gallery of designs and rooms people shared. */
  library: "/library",
  libraryDesign: "/library/designs/$designId",
  libraryRoom: "/library/rooms/$roomId",
  /** The blog: its list, and one post by its address. */
  blog: "/blog",
  blogPost: "/blog/$slug",
  build: "/build",
  plan: "/build/$planId",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  signIn: "/sign-in",
  signUp: "/sign-up",
  /** The legal pages: the Terms of Use and the Privacy Policy. */
  terms: "/terms",
  privacy: "/privacy",
  /** How it works and the questions people ask, and the About page. */
  faq: "/faq",
  about: "/about",
} as const

/** The walkthroughs on the How it works page: how long each part of a step lasts (ms) and where the cursor starts (fractions of the picture). */
export const HOWTO = {
  showMs: 900,
  moveMs: 1300,
  clickMs: 800,
  holdMs: 2600,
  cursorStart: { x: 0.9, y: 0.92, w: 0, h: 0 },
} as const

/**
 * The legal pages' details. Replace the contact address with the real one before the site is published, and set the date
 * when the texts (`features/legal`) change.
 */
export const LEGAL = {
  /** Where questions and requests about the terms and about personal data go. */
  contactEmail: "hello@designapp.example",
  /** When the texts last changed, as YYYY-MM-DD. */
  updated: "2026-12-18",
} as const

/** Page addresses with their ids filled in, for redirects back after sign-in. */
export const PATHS = {
  design: (id: string) => `/designs/${id}`,
  floors: "/build?kind=floor",
} as const

/** TanStack Query cache keys. */
export const QUERY_KEYS = {
  account: ["account"] as const,
  ai: ["ai"] as const,
  designs: ["designs"] as const,
  design: (id: string) => ["designs", id] as const,
  room: (id: string) => ["rooms", id] as const,
  rooms: ["rooms"] as const,
  roomTakes: (id: string) => ["rooms", id, "takes"] as const,
  /** A room's "Change with AI" while it runs (a mutation key), so the photo page can show it on the photo. */
  roomTakeChange: (id: string) => ["rooms", id, "take-change"] as const,
  /** The gallery lists, whatever their search (cleared when something is shared or unshared). */
  gallery: ["gallery"] as const,
  /** The slugs of the blog posts the signed-in user has read. */
  blogReads: ["blog", "reads"] as const,
  /** The likes and dislikes of the blog posts. */
  blogVotes: ["blog", "votes"] as const,
  galleryList: (search: string) => ["gallery", "list", search] as const,
  galleryDesign: (id: string) => ["gallery", "designs", id] as const,
  galleryRoom: (id: string) => ["gallery", "rooms", id] as const,
  palettes: ["palettes"] as const,
  /** The list of built rooms (summaries). */
  plans: ["plans"] as const,
  plan: (id: string) => ["plans", id] as const,
  floors: ["floors"] as const,
  catalog: (roomType: string) => ["catalog", roomType] as const,
  products: ["products"] as const,
} as const

/** Request headers the app sets. */
export const HEADERS = { acceptLanguage: "Accept-Language" } as const

/** Browser storage keys. The theme key is also read by the pre-paint script in index.html. */
export const STORAGE_KEYS = {
  theme: "designapp-theme",
  ai: "designapp.ai",
  /** When each email last asked for a password reset, in this tab. */
  resetSent: "designapp.reset-sent",
  /** The room builder's catalog sections the user collapsed, by name. */
  builderCollapsed: "designapp.builder.collapsed",
  /** The photo look the user last picked in Generate photo (`PHOTO_LOOK`). */
  photoLook: "designapp.photo-look",
  /** What was picked for a room's next redesign, in this tab; the room's id follows. */
  redesignChoices: "designapp.redesign-choices.",
  /** The language the user picked (`LANGUAGE`); without one, the browser's language decides. */
  language: LANGUAGE_STORAGE_KEY,
} as const

/** Limits. The API's own limits are named next to each. */
export const LIMITS = {
  /** Photo uploads: Application Constants.Photos.MaxUploadMegabytes. */
  photoMegabytes: 15,
  photoBytes: 15 * 1024 * 1024,
  /** Domain Constants.Designs. */
  design: { name: 80, description: 300, rooms: 20 },
  /** Domain Constants.Floors. */
  floor: { name: 80, rooms: 30 },
  /** Api Constants.Accounts.MinPasswordLength. */
  minPasswordLength: 8,
  /** How far a view zooms: from the whole picture to 12 times, 1.5 times per button press, and per pixel of a wheel turn. */
  zoom: { min: 1, max: 12, step: 1.5, wheel: 0.0015 },
  /** A press that moves less than this (CSS px) is a tap, not a drag. */
  tapSlop: 5,
  /** Failed room and built-room loads tried again (a 404 never is). */
  roomRetries: 2,
} as const

/** Timings in milliseconds. */
export const TIMINGS = {
  /** How long the account answer is reused. */
  accountStaleMs: 60_000,
  /** The wait before asking for another reset email (Api Constants.Accounts.ResetEmailCooldown). */
  resetCooldownMs: 60_000,
} as const

/** File types. Mirrors what the API reads (Infrastructure Constants.Messages.UnsupportedPhoto). */
export const MIME = {
  json: "application/json",
  photos: ["image/jpeg", "image/png", "image/webp"],
  anyImage: "image/*",
  /** Other names systems give the photo types (older browsers and some tools call a JPEG `image/jpg` or `image/pjpeg`). */
  photoAliases: ["image/jpg", "image/pjpeg"],
  /** The file endings of the photo types, for files a system gives no type (or a generic one). */
  photoExtensions: [".jpg", ".jpeg", ".jfif", ".png", ".webp"],
} as const

/** The user's theme choice; system follows the OS setting. */
export const THEME = { light: "light", dark: "dark", system: "system" } as const

export type Theme = (typeof THEME)[keyof typeof THEME]

/**
 * Whether a stored value is one of an enum's values.
 * @param values - The enum object, such as AI_MODE.
 * @param value - The value to check.
 */
export function isEnumValue<T extends Record<string, string>>(values: T, value: unknown): value is T[keyof T] {
  return typeof value === "string" && (Object.values(values) as string[]).includes(value)
}

/** What kind of thing an uploaded product is (Domain Constants.ProductCategory), in the order the choices are listed. */
export const PRODUCT_CATEGORY = {
  Furniture: "Furniture", Storage: "Storage", Lighting: "Lighting", Decor: "Decor", Textiles: "Textiles", Plants: "Plants", Other: "Other",
} as const

export type ProductCategory = (typeof PRODUCT_CATEGORY)[keyof typeof PRODUCT_CATEGORY]

/** The product categories' names in the language in use. */
export const PRODUCT_CATEGORY_NAMES: Record<ProductCategory, string> = localizedNames("enum.PRODUCT_CATEGORY", Object.values(PRODUCT_CATEGORY))

/** How an uploaded product is drawn in 3D, by where it goes (Domain Constants.Products allows only these shapes). */
export const PRODUCT_PLACEMENTS = [
  { shape: ITEM_SHAPE.Box, get label() { return t("product.placeBox") } },
  { shape: ITEM_SHAPE.Cylinder, get label() { return t("product.placeCylinder") } },
  { shape: ITEM_SHAPE.WallBox, get label() { return t("product.placeWall") } },
] as const

/** My designs: how many designs one page shows. */
export const DESIGNS = { pageSize: 9 } as const

/** The public gallery (API Application Constants.Gallery). */
export const GALLERY = {
  /** What a lone photo leaves out of the window's height (header, title, padding, air), so it fits without scrolling. */
  singlePhotoChrome: "17rem",
  /** How many entries a page holds. */
  pageSize: 20,
  /** The longest search text, in characters (the API cuts more off). */
  maxSearch: 100,
  /** How long to wait after a key press before searching, in milliseconds. */
  searchDelayMs: 350,
  /** How long a loaded page counts as fresh, in milliseconds. */
  staleMs: 30_000,
  /** The file name a library photo is uploaded under when the user restyles it. */
  restyleFileName: "library-photo.jpg",
  /** Four comma-separated colors, as a restyled photo's palette comes in the Redesign page's address. */
  palettePattern: /^#[0-9A-Fa-f]{6}(,#[0-9A-Fa-f]{6}){3}$/,
} as const

/** Marking a product on a photo, and the limits of what is shared (Domain Constants.Products). */
export const PRODUCTS = {
  name: 60, material: 40, notes: 300,
  /** The smallest and biggest side of a product, in centimetres. */
  size: { min: 2, max: 400 },
  /** What a new product's size starts at, in centimetres. */
  defaultSize: { width: 60, depth: 60, height: 60 },
  /** How many parts of one photo can be marked, each in its own color. */
  maxAreas: 6,
  /** The longest side of the photo while marking, in pixels (a bigger photo is drawn smaller). */
  workingEdge: 1000,
  /** The smallest side of a marked rectangle, as a share of the photo's side (a smaller drag is a click). */
  minMark: 0.02,
  /** The longest side of a cropped image sent to the API, in pixels. */
  cropEdge: 1200,
  cropQuality: 0.9,
  /** Requests the transparent preview and clips its background in the scene and object masks. */
  cutout: { query: "cutout", alphaTest: 0.5 },
  /** How long the Upload screen takes to slide in or out, in milliseconds (keep equal to the duration classes in product-screen). */
  slideMs: 500,
  /** How many products of a category one request loads (the API's Products.PageSize). */
  pageSize: 40,
  /** The key of the catalog objects made from products (followed by the product's id). */
  keyPrefix: "upload-",
} as const

/** The colors the marked parts of a photo are painted in, one each. */
export const MARK_COLORS = ["#E4572E", "#2E86DE", "#17A589", "#F5B700", "#8E44AD", "#E84393"] as const

/** The upload form's field names for a product (the API's UploadProductForm). */
export const PRODUCT_FIELDS = {
  image: "image", source: "source", selectionX: "selectionX", selectionY: "selectionY", selectionWidth: "selectionWidth", selectionHeight: "selectionHeight", name: "name", planId: "planId", category: "category", shape: "shape", width: "width", depth: "depth", height: "height", color: "color", material: "material", notes: "notes",
} as const

/** Paint-like colors offered for every object: warm neutrals, earthy tones and a few deep accents. */
export const SWATCHES = [
  "#F4F1EA", "#E8DCC8", "#D8C3A5", "#C9A27E", "#B5543C", "#8C3B2E",
  "#D9C27A", "#A8B89A", "#7D8B6A", "#4F6B3A", "#9DB4C0", "#4A6274",
  "#2E4057", "#6E5A7E", "#8A8580", "#2F2C2A",
] as const

/** The names of the RAL Classic families, by the first digit of the code. */
export const RAL_FAMILIES: Record<string, string> = {
  "1": "Yellows and beiges",
  "2": "Oranges",
  "3": "Reds",
  "4": "Violets",
  "5": "Blues",
  "6": "Greens",
  "7": "Greys",
  "8": "Browns",
  "9": "Whites and blacks",
}

/** Messages shown to people: toasts, errors, empty states and confirm dialogs. */
export const MESSAGES = {
  get passwordChanged() {
    return t("msg.passwordChanged")
  },
  get googleWindowBlocked() {
    return t("msg.googleWindowBlocked")
  },
  get googlePasswordRemoved() {
    return t("msg.googlePasswordRemoved")
  },
  get editObjectUnavailable() {
    return t("msg.editObjectUnavailable")
  },
  get network() {
    return t("msg.network")
  },
  get notFound() {
    return t("msg.notFound")
  },
  get tooLarge() {
    return t("msg.tooLarge", { mb: LIMITS.photoMegabytes })
  },
  get tooManyRequests() {
    return t("msg.tooManyRequests")
  },
  get serverError() {
    return t("msg.serverError")
  },
  get pageFailed() {
    return t("msg.pageFailed")
  },
  get pageFailedHint() {
    return t("msg.pageFailedHint")
  },
  get unknownError() {
    return t("msg.unknownError")
  },
  get uploadCancelled() {
    return t("msg.uploadCancelled")
  },
  get wrongFileType() {
    return t("msg.wrongFileType")
  },
  get fileTooLarge() {
    return t("msg.fileTooLarge", { mb: LIMITS.photoMegabytes })
  },
  get signedOut() {
    return t("msg.signedOut")
  },
  get photoChanged() {
    return t("msg.photoChanged")
  },
  get photoDescribed() {
    return t("msg.photoDescribed")
  },
  /** A photo of a room was deleted. */
  get photoDeleted() {
    return t("msg.photoDeleted")
  },
  /** Asks before deleting one of a room's photos. */
  get deletePhotoText() {
    return t("msg.deletePhotoText")
  },
  photosFailed(count: number, why: string) {
    return t("msg.photosFailed", { count, why })
  },
  get savedToPlanDesign() {
    return t("msg.savedToPlanDesign")
  },
  /** A view of a room's 360° photo saved as one of its photos. */
  get panoramaViewSaved() {
    return t("msg.panoramaViewSaved")
  },
  /** A room's 360° photo that can't be shown. */
  get panoramaLoadFailed() {
    return t("msg.panoramaLoadFailed")
  },
  /** A photo was made the room's photo. */
  get roomPhotoChosen() {
    return t("msg.roomPhotoChosen")
  },
  get planSaveFailed() {
    return t("msg.planSaveFailed")
  },
  get planGone() {
    return t("msg.planGone")
  },
  get catalogLoadFailed() {
    return t("msg.catalogLoadFailed")
  },
  /** A builder list the search leaves empty. */
  searchNoMatch(noun: string, query: string) {
    return t("msg.searchNoMatch", { noun, query })
  },
  /** A builder list that is empty with nothing searched. */
  get listNoMatch() {
    return t("msg.listNoMatch")
  },
  get guideFailed() {
    return t("msg.guideFailed")
  },
  get productSignIn() {
    return t("msg.productSignIn")
  },
  productNeedsMark(name: string) {
    return t("msg.productNeedsMark", { name })
  },
  productNeedsSize(name: string) {
    return t("msg.productNeedsSize", { name, min: PRODUCTS.size.min, max: PRODUCTS.size.max })
  },
  get productNeedsName() {
    return t("msg.productNeedsName")
  },
  productAdded(count: number) {
    return t("msg.productAdded", { count })
  },
  get productSaved() {
    return t("msg.productSaved")
  },
  get productSaveFailed() {
    return t("msg.productSaveFailed")
  },
  get productSuggestNeedsMark() {
    return t("msg.productSuggestNeedsMark")
  },
  get productSuggested() {
    return t("msg.productSuggested")
  },
  get productPhotoFailed() {
    return t("msg.productPhotoFailed")
  },
  productShareFailed(shared: number, error: string) {
    return t("msg.productShareFailed", { shared, error })
  },
  get productRemoved() {
    return t("msg.productRemoved")
  },
  get productsLoadFailed() {
    return t("msg.productsLoadFailed")
  },
  get productsPickCategory() {
    return t("msg.productsPickCategory")
  },
  get productsNoneInCategory() {
    return t("msg.productsNoneInCategory")
  },
  objectDescribed(label: string) {
    return t("msg.objectDescribed", { label })
  },
  wallItemAdded(label: string, wall: string) {
    return t("msg.wallItemAdded", { label, wall: wall.toLowerCase() })
  },
  get designUpdated() {
    return t("msg.designUpdated")
  },
  get designDeleted() {
    return t("msg.designDeleted")
  },
  get roomRemoved() {
    return t("msg.roomRemoved")
  },
  get discardRoomTitle() {
    return t("msg.discardRoomTitle")
  },
  get discardRoomText() {
    return t("msg.discardRoomText")
  },
  get lastRoom() {
    return t("msg.lastRoom")
  },
  removeRoomTitle(label: string) {
    return t("msg.removeRoomTitle", { label: label.toLowerCase() })
  },
  get removeRoomText() {
    return t("msg.removeRoomText")
  },
  deleteDesignTitle(name: string) {
    return t("msg.deleteDesignTitle", { name })
  },
  deleteDesignText(rooms: string) {
    return t("msg.deleteDesignText", { rooms })
  },
  get designSignIn() {
    return t("msg.designSignIn")
  },
  get designsSignIn() {
    return t("msg.designsSignIn")
  },
  get designsInAccount() {
    return t("msg.designsInAccount")
  },
  get designsAnyDevice() {
    return t("msg.designsAnyDevice")
  },
  get designNotFound() {
    return t("msg.designNotFound")
  },
  get designLoadFailed() {
    return t("msg.designLoadFailed")
  },
  get designMaybeDeleted() {
    return t("msg.designMaybeDeleted")
  },
  get designsLoadFailed() {
    return t("msg.designsLoadFailed")
  },
  get galleryLoadFailed() {
    return t("msg.galleryLoadFailed")
  },
  get galleryEmpty() {
    return t("msg.galleryEmpty")
  },
  get galleryEmptyHint() {
    return t("msg.galleryEmptyHint")
  },
  get galleryNoMatch() {
    return t("msg.galleryNoMatch")
  },
  get galleryNoMatchHint() {
    return t("msg.galleryNoMatchHint")
  },
  get galleryVoteSignIn() {
    return t("msg.galleryVoteSignIn")
  },
  get galleryGone() {
    return t("msg.galleryGone")
  },
  get galleryGoneHint() {
    return t("msg.galleryGoneHint")
  },
  get noDesigns() {
    return t("msg.noDesigns")
  },
  get noDesignsHint() {
    return t("msg.noDesignsHint")
  },
  get roomNotFound() {
    return t("msg.roomNotFound")
  },
  get roomMaybeRemoved() {
    return t("msg.roomMaybeRemoved")
  },
  get libraryLoadFailed() {
    return t("msg.libraryLoadFailed")
  },
  get noSampleHouses() {
    return t("msg.noSampleHouses")
  },
  get noSampleHousesHint() {
    return t("msg.noSampleHousesHint")
  },
  get planOpenFailed() {
    return t("msg.planOpenFailed")
  },
  get planMaybeDeleted() {
    return t("msg.planMaybeDeleted")
  },
  get palettesLoadFailed() {
    return t("msg.palettesLoadFailed")
  },
  get floorsLoadFailed() {
    return t("msg.floorsLoadFailed")
  },
  floorSaveFailed(reason: string) {
    return t("msg.floorSaveFailed", { reason })
  },
  floorRoomNotAdded(reason: string) {
    return t("msg.floorRoomNotAdded", { reason })
  },
  get floorDeleted() {
    return t("msg.floorDeleted")
  },
  deleteFloorTitle(name: string) {
    return t("msg.deleteFloorTitle", { name })
  },
  get deleteFloorText() {
    return t("msg.deleteFloorText")
  },
} as const

/** The Copy link and Download buttons of a photo: file types and names, and how long the tick and the download address last. */
export const PHOTO_ACTIONS = {
  /** The file extension of each image type the API serves. */
  extensions: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>,
  /** The extension when the type is none of those. */
  defaultExtension: "jpg",
  /** Characters a file name can't hold. */
  unsafeName: /[\\/:*?"<>|]/g,
  /** The longest file name, before its extension. */
  nameLength: 80,
  /** How long (ms) the link button shows a tick after copying. */
  tickMs: 1800,
  /** How long (ms) the temporary download address is kept after the click. */
  revokeMs: 10000,
} as const

/** The blog topics' names, in the language in use (read when shown). */
export const BLOG_TOPIC_NAMES = {
  get "design-patterns"() {
    return t("blog.topicDesignPatterns")
  },
  get trends() {
    return t("blog.topicTrends")
  },
  get "how-to"() {
    return t("blog.topicHowTo")
  },
} as const

/** The blog's numbers. */
export const BLOG = {
  /** How many other posts a post's page offers to read next. */
  relatedCount: 2,
  /** How many posts a page of the blog's list holds. */
  pageSize: 6,
} as const
