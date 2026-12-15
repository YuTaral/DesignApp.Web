/** The app's general values: API paths, routes, query and storage keys, limits, timings, the theme, products, swatches and the messages it shows. */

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
  /** Reads an uploaded room's photo into a new room plan. */
  roomPlan: (id: string) => `/api/rooms/${id}/plan`,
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
  library: "/api/library",
  /** The public gallery's list (queries: q, kind, roomType, sort, page). */
  gallery: "/api/gallery",
  galleryDesign: (id: string) => `/api/gallery/designs/${id}`,
  galleryRoom: (id: string) => `/api/gallery/rooms/${id}`,
  /** Likes or dislikes a public design or room (PUT { vote }). */
  galleryVote: (kind: GalleryKind, id: string) => `/api/gallery/${kind === GALLERY_KIND.Design ? "designs" : "rooms"}/${id}/vote`,
  /** Makes a design public or private. */
  designPublic: (id: string) => `/api/designs/${id}/public`,
  /** Makes a room's photos public or private. */
  roomPublic: (id: string) => `/api/rooms/${id}/public`,
  libraryLayoutPlan: (designId: string, roomId: string, layoutId: string) => `/api/library/${designId}/${roomId}/${layoutId}/plan`,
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
  designs: "/designs",
  design: "/designs/$designId",
  /** The public gallery of designs and rooms people shared. */
  library: "/library",
  libraryDesign: "/library/designs/$designId",
  libraryRoom: "/library/rooms/$roomId",
  /** The sample houses, to build in 3D from. */
  samples: "/samples",
  build: "/build",
  plan: "/build/$planId",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  signIn: "/sign-in",
  signUp: "/sign-up",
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
  library: ["library"] as const,
  /** The gallery lists, whatever their search (cleared when something is shared or unshared). */
  gallery: ["gallery"] as const,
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

/** How an uploaded product is drawn in 3D, by where it goes (Domain Constants.Products allows only these shapes). */
export const PRODUCT_PLACEMENTS = [
  { shape: ITEM_SHAPE.Box, label: "On the floor, a block" },
  { shape: ITEM_SHAPE.Cylinder, label: "On the floor, round" },
  { shape: ITEM_SHAPE.WallBox, label: "On a wall" },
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
  passwordChanged: "Password changed. Sign in with the new one.",
  googleWindowBlocked: "Your browser blocked Google's window. Allow pop-ups for this site and try again.",
  googlePasswordRemoved: "Your old password was removed to keep the account safe. Use \"Forgot password?\" to set a new one.",
  editObjectUnavailable: "This product changed while the editor was open. Reopen it to try again.",
  network: "Can't reach DesignApp right now. Check your connection and try again.",
  notFound: "We couldn't find that.",
  tooLarge: `That photo is too large. Use one under ${LIMITS.photoMegabytes} MB.`,
  tooManyRequests: "That's a lot of tries in a short time. Try again in a little while.",
  serverError: "Something went wrong on our side. Try again in a moment.",
  pageFailed: "This page didn't load",
  pageFailedHint: "Reload to try again. If it keeps happening, check your connection.",
  unknownError: "Something went wrong. Try again.",
  uploadCancelled: "The upload was cancelled.",
  wrongFileType: "Use a JPG, PNG or WebP photo.",
  fileTooLarge: `That photo is over ${LIMITS.photoMegabytes} MB. Try a smaller one.`,
  signedOut: "Signed out",
  photoChanged: "The changed photo is ready.",
  photoDescribed: "Description saved.",
  /** A photo of a room was deleted. */
  photoDeleted: "The photo was deleted.",
  /** Asks before deleting one of a room's photos. */
  deletePhotoText: "The photo is deleted for good. When it is the room's photo, the next one takes its place.",
  photosFailed: (count: number, why: string) => `${count === 1 ? "One photo" : `${count} photos`} couldn't be made: ${why}`,
  savedToPlanDesign: "Saved to the room's design.",
  /** A view of a room's 360° photo saved as one of its photos. */
  panoramaViewSaved: "Saved as one of the room's photos.",
  /** A room's 360° photo that can't be shown. */
  panoramaLoadFailed: "Couldn't show the 360° photo. Reload the page to try again.",
  /** A photo was made the room's photo. */
  roomPhotoChosen: "This is now the room's photo.",
  photoPlanLeftOut: (names: string[]) => `Left out, as they didn't fit the room: ${names.join(", ")}. Add them from the left if you want them.`,
  planSaveFailed: "Couldn't save the room. It is tried again every few seconds; leave the page open until it says Saved.",
  planGone: "This room was deleted, in another tab or on another device, so changes to it can't be saved.",
  catalogLoadFailed: "Couldn't load the common objects. Reload the page.",
  /** A builder list the search leaves empty. */
  searchNoMatch: (noun: string, query: string) => `No ${noun} match “${query}”.`,
  /** A builder list that is empty with nothing searched. */
  listNoMatch: "None here; try Other below.",
  guideFailed: "Couldn't draw the 3D view of the room.",
  productSignIn: "Sign in to upload products: everyone can use them.",
  productNeedsMark: (name: string) => `Draw a rectangle round ${name} in the photo.`,
  productNeedsSize: (name: string) => `Give ${name} a width, depth and height between ${PRODUCTS.size.min} and ${PRODUCTS.size.max} cm.`,
  productNeedsName: "Name each marked part.",
  productAdded: (count: number) => (count === 1 ? "Added 1 product to the room. Everyone can use it now." : `Added ${count} products to the room. Everyone can use them now.`),
  productSaved: "Product saved.",
  productSaveFailed: "The product couldn't be saved.",
  productSuggestNeedsMark: "Draw a rectangle round the product first: the AI reads that part of the photo.",
  productSuggested: "Details filled in. Check them before you add the product.",
  productPhotoFailed: "The product's photo couldn't be loaded.",
  productShareFailed: (shared: number, error: string) => `${shared} shared before it stopped: ${error}`,
  productRemoved: "Product removed.",
  productsLoadFailed: "Couldn't load the uploaded products.",
  productsPickCategory: "Choose a category to see its products.",
  productsNoneInCategory: "Nobody shared a product in this category yet.",
  objectDescribed: (label: string) => `Added the ${label}. Drag it where it belongs.`,
  wallItemAdded: (label: string, wall: string) => `Added the ${label} to the ${wall.toLowerCase()}. Drag it into place.`,
  designUpdated: "Design updated",
  designDeleted: "Design deleted",
  roomRemoved: "Room removed",
  discardRoomTitle: "Leave without a photo?",
  discardRoomText: "A room is kept only once it has a photo. Leave now and this room is deleted.",
  lastRoom: "A design needs at least one room. Delete the design instead.",
  removeRoomTitle: (label: string) => `Remove ${label.toLowerCase()}?`,
  removeRoomText: "The room and its photos are deleted. The rest of the design stays.",
  deleteDesignTitle: (name: string) => `Delete “${name}”?`,
  deleteDesignText: (rooms: string) => `Its ${rooms}, their photos and colors are deleted for good.`,
  designSignIn: "Sign in to see this design",
  designsSignIn: "Sign in to see your designs",
  designsInAccount: "Designs are saved to your account.",
  designsAnyDevice: "Designs are saved to your account, so you can open them on any device.",
  designNotFound: "We couldn't find that design",
  designLoadFailed: "We couldn't load this design",
  designMaybeDeleted: "It may have been deleted.",
  designsLoadFailed: "We couldn't load your designs",
  galleryLoadFailed: "Couldn't load the gallery",
  galleryEmpty: "Nothing shared yet",
  galleryEmptyHint: "Designs and rooms appear here when their makers make them public.",
  galleryNoMatch: "Nothing matches",
  galleryNoMatchHint: "Try another word, or clear the filters.",
  galleryVoteSignIn: "Sign in to like or dislike",
  galleryGone: "This isn't shared",
  galleryGoneHint: "Its maker may have made it private again.",
  noDesigns: "No designs yet",
  noDesignsHint: "Build a room in the Builder, or start from a photo: its photos are saved to a design.",
  roomNotFound: "We couldn't find that room",
  roomMaybeRemoved: "It may have been removed. Build a room in the Builder to start a new design.",
  libraryLoadFailed: "We couldn't load the sample houses",
  noSampleHouses: "No sample houses yet",
  noSampleHousesHint: "They appear here once the API has loaded them.",
  planOpenFailed: "We couldn't open this room",
  planMaybeDeleted: "It may have been deleted, or the link is wrong.",
  palettesLoadFailed: "The paint colors couldn't be loaded.",
  floorsLoadFailed: "We couldn't load your floors",
  floorSaveFailed: (reason: string) => `The floor couldn't be saved. ${reason}`,
  floorRoomNotAdded: (reason: string) => `The room was built, but it couldn't be added to the floor. ${reason}`,
  floorDeleted: "Floor deleted. Its rooms are kept.",
  deleteFloorTitle: (name: string) => `Delete “${name}”?`,
  deleteFloorText: "Only the floor is deleted: its rooms are kept and can be added to another floor.",
} as const
