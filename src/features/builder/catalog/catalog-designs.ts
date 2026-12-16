import { tn } from "@/lib/i18n"
import { OBJECT_STYLE, OBJECT_STYLES, type ObjectStyle } from "@/lib/constants"
import { kitchenDesigns, kitchenFamilies } from "./kitchen-designs"
import { bedroomDesigns, bedroomFamilies, bedroomFamilyForStyle } from "./bedroom-designs"
import { bathroomDesigns, bathroomFamilies } from "./bathroom-designs"
import { diningDesigns, diningFamilies } from "./dining-designs"
import { officeDesigns, officeFamilies } from "./office-designs"
import { kidsDesigns, kidsFamilies } from "./kids-designs"
import { hallwayDesigns, hallwayFamilies } from "./hallway-designs"
import { laundryDesigns, laundryFamilies } from "./laundry-designs"
import { closetDesigns, closetFamilies } from "./closet-designs"

/** Construction presets grouped by the kind of product they model. */
const designs = {
  ...kitchenDesigns,
  ...bedroomDesigns,
  ...bathroomDesigns,
  ...diningDesigns,
  ...officeDesigns,
  ...kidsDesigns,
  ...hallwayDesigns,
  ...laundryDesigns,
  ...closetDesigns,
  rug: ["BorderedRug", "StripedRug", "DiamondRug", "RibbedRug", "MedallionRug"],
  bookshelf: ["OpenBookcase", "GridBookcase", "LadderBookcase", "DrawerBookcase", "AsymmetricBookcase"],
  lamp: ["DrumShade", "ConeShade", "GlobeShade", "PleatedShade", "CageShade"],
  plant: ["CylinderPlanter", "TaperedPlanter", "BowlPlanter", "RaisedPlanter", "WovenPlanter"],
  tv: ["SlimScreen", "FramedScreen", "SoundbarScreen", "RecessedScreen", "BacklitScreen"],
  padded: ["PipedCushion", "TuftedCushion", "ChanneledCushion", "LayeredCushion", "BoxedCushion"],
  chair: ["SpindleChair", "SlatChair", "ShellChair", "UpholsteredChair", "ArmChair"],
  fire: ["MantelFire", "LinearFire", "StoveFire", "HearthFire", "ArchedFire"],
  basket: ["OpenBasket", "LiddedBasket", "WireBasket", "HandledBasket", "LinedBasket"],
  window: ["PictureWindow", "CasementWindow", "SashWindow", "GridWindow", "TransomWindow"],
  door: ["FlushDoor", "ShakerDoor", "GlazedDoor", "PlankDoor", "ThreePanelDoor"],
  opening: ["FlushReveal", "DeepReveal", "BeadedReveal", "LinedReveal", "PilasterReveal"],
  picture: ["SlimFrame", "MattedFrame", "BeveledFrame", "DoubleFrame", "GalleryFrame"],
  shelf: ["FloatingShelf", "BracketShelf", "BoxShelf", "RailShelf", "TierShelf"],
  radiator: ["ColumnRadiator", "PanelRadiator", "TubeRadiator", "FinRadiator", "CoverRadiator"],
  clock: ["MinimalClock", "StationClock", "RomanClock", "SquareClock", "PendulumClock"],
  niche: ["PlainNiche", "LinedNiche", "SingleNiche", "TierNiche", "LitNiche"],
  air: ["SlotVent", "LouverVent", "PanelVent", "PerforatedVent", "LinearVent"],
  spot: ["TrimlessSpot", "ReflectorSpot", "BaffleSpot", "AdjustableSpot", "DiffusedSpot"],
  track: ["CylinderTrack", "GlobeTrack", "ConeTrack", "BarTrack", "BoxTrack"],
  column: ["SmoothColumn", "FlutedColumn", "PaneledColumn", "BandedColumn", "TaperedColumn"],
  sofa: ["BenchSeat", "RolledTufted", "PillowBack", "TrackArms", "ChannelBack"],
  table: ["CrossedTrestle", "MetalGlass", "PedestalTop", "OpenShelf", "DrawerStorage"],
  media: ["OpenMedia", "SlattedMedia", "DrawerMedia", "GlassMedia", "ShakerMedia"],
} satisfies Record<string, ObjectStyle[]>

type Family = keyof typeof designs

/** Catalog variant names encountered when adding or editing an object with construction choices. */
const catalogFamilies: Readonly<Record<string, Family | undefined>> = {
  ...kitchenFamilies,
  ...bedroomFamilies,
  ...bathroomFamilies,
  ...diningFamilies,
  ...officeFamilies,
  ...kidsFamilies,
  ...hallwayFamilies,
  ...laundryFamilies,
  ...closetFamilies,
  "three-seat sofa": "sofa",
  "l-shaped corner sofa": "sofa",
  "p-shaped corner sofa": "sofa",
  "armchair": "sofa",
  "wingback armchair": "sofa",
  "club chair": "sofa",
  "coffee table": "table",
  "round coffee table": "table",
  "oval coffee table": "table",
  "tv stand": "media",
  "wide tv stand": "media",
  "tv media unit": "media",
  "rug": "rug",
  "round rug": "rug",
  "large rug": "rug",
  "bookshelf": "bookshelf",
  "wide bookshelf": "bookshelf",
  "low bookshelf": "bookshelf",
  "side table": "table",
  "square side table": "table",
  "tall side table": "table",
  "floor lamp": "lamp",
  "arc floor lamp": "lamp",
  "tripod floor lamp": "lamp",
  "potted plant": "plant",
  "small potted plant": "plant",
  "tall potted plant": "plant",
  "sideboard": "media",
  "short sideboard": "media",
  "highboard": "media",
  "wall tv": "tv",
  "large wall tv": "tv",
  "small wall tv": "tv",
  "round pouf": "padded",
  "square ottoman": "padded",
  "large round ottoman": "padded",
  "console table": "table",
  "slim console table": "table",
  "long console table": "table",
  "accent lounge chair": "chair",
  "egg chair": "chair",
  "rocking chair": "chair",
  "fireplace with a mantel": "fire",
  "modern built-in fireplace": "fire",
  "wood-burning stove": "fire",
  "floor cushion": "padded",
  "square floor cushion": "padded",
  "large floor cushion": "padded",
  "basket with blankets": "basket",
  "large storage basket": "basket",
  "log basket": "basket",
  "window": "window",
  "small window": "window",
  "tall window": "window",
  "wide window": "window",
  "panoramic window": "window",
  "ribbon window": "window",
  "french window": "window",
  "single french window": "window",
  "sliding glass door": "window",
  "arched window": "window",
  "small arched window": "window",
  "tall arched window": "window",
  "door": "door",
  "narrow door": "door",
  "wide door": "door",
  "double door": "door",
  "wide double door": "door",
  "tall double door": "door",
  "archway": "opening",
  "square opening": "opening",
  "wide arched opening": "opening",
  "painting": "picture",
  "large painting": "picture",
  "tall painting": "picture",
  "mirror": "picture",
  "round mirror": "picture",
  "full-length mirror": "picture",
  "wall shelf": "shelf",
  "long wall shelf": "shelf",
  "box shelf": "shelf",
  "radiator": "radiator",
  "column radiator": "radiator",
  "tall vertical radiator": "radiator",
  "round wall clock": "clock",
  "large wall clock": "clock",
  "station wall clock": "clock",
  "wall sconce": "lamp",
  "pair of wall sconces": "lamp",
  "swing-arm wall lamp": "lamp",
  "arched wall niche": "niche",
  "square wall niche": "niche",
  "wall niche with shelves": "niche",
  "leaning floor mirror": "picture",
  "arched floor mirror": "picture",
  "wide floor mirror": "picture",
  "fiddle leaf fig in a pot": "plant",
  "kentia palm in a pot": "plant",
  "olive tree in a pot": "plant",
  "floating shelf with books": "shelf",
  "two floating shelves with books": "shelf",
  "picture ledge": "shelf",
  "air conditioner": "air",
  "slim air conditioner": "air",
  "high air conditioner": "air",
  "set of three framed prints": "picture",
  "gallery wall of framed prints": "picture",
  "pair of framed prints": "picture",
  "carpet": "rug",
  "runner carpet": "rug",
  "round carpet": "rug",
  "dome pendant light": "lamp",
  "globe pendant light": "lamp",
  "cluster pendant light": "lamp",
  "glass lantern pendant": "lamp",
  "glass bell jar pendant": "lamp",
  "clear glass globe pendant": "lamp",
  "starburst chandelier": "lamp",
  "brass ring chandelier": "lamp",
  "linear pendant chandelier": "lamp",
  "recessed spotlight": "spot",
  "row of recessed spotlights": "spot",
  "grid of recessed spotlights": "spot",
  "chandelier": "lamp",
  "small chandelier": "lamp",
  "large chandelier": "lamp",
  "flush ceiling lamp": "lamp",
  "large flush ceiling lamp": "lamp",
  "square flush ceiling lamp": "lamp",
  "short track light": "track",
  "track light": "track",
  "long track light": "track",
  "round column": "column",
  "square pillar": "column",
  "slim round column": "column",
}

/** Resolves the catalog family, using a distinct bedroom preset to recognize renamed furniture. */
function familyFor(label: string, style?: ObjectStyle | null): Family | undefined {
  const key = label.toLowerCase()

  if (Object.hasOwn(catalogFamilies, key)) {
    return catalogFamilies[key]
  }

  return style ? bedroomFamilyForStyle(style) : undefined
}

/** Finds the construction options for a catalog variant or a renamed piece with a recognizable preset. */
export function catalogDesigns(label: string, style?: ObjectStyle | null): readonly ObjectStyle[] | undefined {
  const family = familyFor(label, style)

  return family ? designs[family] : undefined
}

/** Resolves a selected preset to the construction family and its model index. */
export function catalogDesign(label: string, style?: ObjectStyle | null) {
  const family = familyFor(label, style)

  if (!family || !style) {
    return null
  }

  const choices: readonly ObjectStyle[] = designs[family]
  const index = choices.indexOf(style)

  return index < 0 ? null : { family, index }
}

/**
 * The construction of a catalog piece that has no model but its presets (a wall clock, a wall sconce): the chosen style's,
 * or the usual one while none is chosen.
 * @param label - The object's name.
 * @param style - The chosen style, if any.
 */
export function presetDesign(label: string, style?: ObjectStyle | null) {
  const family = familyFor(label, style)
  const chosen = catalogDesign(label, style)

  if (chosen || (family !== "clock" && family !== "lamp")) {
    return chosen
  }

  return { family, index: family === "clock" && /station/i.test(label) ? 1 : 0 }
}

/** The English name of a style, which uses product terminology where two catalog pieces share the same construction. */
function englishStyleName(label: string, style: ObjectStyle) {
  if (/^glass-front upper cabinets$/i.test(label)) {
    const glassNames: Partial<Record<ObjectStyle, string>> = {
      SlabBarFront: "Glass doors · long bar pulls",
      ShakerKnobFront: "Framed glass · knobs",
      FlutedEdgeFront: "Fluted glass · edge pulls",
      HandlelessFront: "Glass doors · recessed pulls",
      ShakerCupFront: "Framed glass · cup pulls",
    }

    return glassNames[style] ?? OBJECT_STYLES[style]
  }

  if (/armchair|club chair/i.test(label) && style === OBJECT_STYLE.BenchSeat) {
    return "Single seat cushion · slim arms"
  }

  if (/sideboard|highboard/i.test(label)) {
    if (style === OBJECT_STYLE.OpenMedia) {
      return "Open display shelves · low plinth"
    }

    if (style === OBJECT_STYLE.ShakerMedia) {
      return "Framed doors · open display shelf"
    }
  }

  if (/^wall-hung toilet$/i.test(label)) {
    const hungNames: Partial<Record<ObjectStyle, string>> = { CloseCoupledToilet: "Tapered pan", SlimSeatToilet: "Slim seat · shadow gap" }

    return hungNames[style] ?? OBJECT_STYLES[style]
  }

  if (/^booster seat on a chair$/i.test(label)) {
    const boosterNames: Partial<Record<ObjectStyle, string>> = {
      StepHighChair: "Wooden booster · guard bar",
      SlattedHighChair: "Spindle back · wooden tray",
      PedestalHighChair: "Rounded moulded booster",
      FoldingHighChair: "Padded booster · armrests",
    }

    return boosterNames[style] ?? OBJECT_STYLES[style]
  }

  if (/^black mesh office chair with armrests$/i.test(label) && style === OBJECT_STYLE.ShellSwivel) {
    return "Mesh back · slim arms"
  }

  if (/^step stool$/i.test(label)) {
    const stepNames: Partial<Record<ObjectStyle, string>> = {
      SlattedStool: "Grooved top tread",
      BlockStool: "Solid side panels",
      WireLegStool: "Metal legs",
      ShelfStool: "Braced legs",
      SaddleStool: "Non-slip grip pad",
    }

    return stepNames[style] ?? OBJECT_STYLES[style]
  }

  return OBJECT_STYLES[style]
}

/**
 * A style's name in the language in use (the English name is what the AI is given).
 * @param label - The object's name.
 * @param style - The style.
 */
export function objectStyleName(label: string, style: ObjectStyle) {
  return tn(englishStyleName(label, style))
}
