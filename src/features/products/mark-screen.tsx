import { useEffect, useMemo, useRef, useState } from "react"
import { PlusIcon, SparklesIcon, Trash2Icon } from "lucide-react"
import { cn } from "cn"
import { toast } from "sonner"

import { SwatchFan } from "@/components/swatch-fan"
import { EditorSteps } from "@/components/editor-steps"
import { PhotoInstructions } from "@/features/builder/inspector/photo-instructions"
import { ScreenLayout } from "@/components/screen-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { errorMessage } from "@/lib/api"
import { ITEM_SHAPE, MARK_COLORS, MESSAGES, PRODUCT_CATEGORY, PRODUCT_CATEGORY_NAMES, PRODUCT_PLACEMENTS, PRODUCTS, type ItemShape, type ProductCategory } from "@/lib/constants"
import { useBuilderStore } from "@/features/builder/room/builder-store"
import { setProductImages } from "@/features/builder/scene/product-texture"
import { toCatalogObject, useShareProducts, useSuggestProduct, useUpdateProduct, type NewProduct, type UploadedProduct } from "./api"
import { averageColor, cropRect, paintRects, rectBetween, wholePhoto, workingSize, type Rect } from "./marking"
import { t } from "@/lib/i18n"

/** What the user says about one marked part of the photo. */
type Area = {
  name: string
  category: ProductCategory
  shape: ItemShape
  width: number
  depth: number
  height: number
  color: string
  material: string
  notes: string
  photoInstructions?: string
  /** The marked rectangle of the photo; null until it is drawn. */
  rect: Rect | null
}

/** A new, empty part. */
function newArea(): Area {
  return { name: "", category: PRODUCT_CATEGORY.Other, shape: ITEM_SHAPE.Box, ...PRODUCTS.defaultSize, color: "#C9A27E", material: "", notes: "", rect: null }
}

/** The part a product was marked as, to change it. */
function areaOf(product: UploadedProduct): Area {
  const { name, category, shape, width, depth, height, color, material, notes } = product
  const rect = { x: product.selectionX, y: product.selectionY, width: product.selectionWidth, height: product.selectionHeight }

  return { name, category, shape: shape as ItemShape, width, depth, height, color, material, notes, rect }
}

/**
 * The Upload screen: shows a photo so the user can draw a rectangle round each product in it (each in its own color), say what each is, and add
 * them to the room (everyone can then use them). With `product` it shows the photo, rectangle and details of a product the user shared, to change them.
 * @param props.file - The photo chosen (a new upload).
 * @param props.product - The product to change, instead of a new photo.
 * @param props.onClose - Called when the screen is left for good (cancelled, added or saved).
 * @param props.photoInstructions - Instructions for the placed item, excluded from the shared catalog.
 * @param props.onSaved - Called after the product changed, with it.
 */
export function MarkScreen({ file, product, photoInstructions, onClose, onSaved }: {
  file?: Blob
  product?: UploadedProduct
  photoInstructions?: string | null
  onClose: () => void
  onSaved?: (product: UploadedProduct, instructions: string) => void
}) {
  const photo = useRef<HTMLImageElement | null>(null)
  const base = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const pixels = useRef<ImageData | null>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState(0)
  const [areas, setAreas] = useState<Area[]>([product ? { ...areaOf(product), photoInstructions: photoInstructions ?? "" } : newArea()])
  const [touched, setTouched] = useState<Set<number>>(new Set(product ? [0] : []))
  const [active, setActive] = useState(0)
  const [pending, setPending] = useState(false)
  const closeRef = useRef(onClose)
  const share = useShareProducts()
  const saveProduct = useUpdateProduct()
  const suggestProduct = useSuggestProduct()
  const colors = useMemo(() => MARK_COLORS.slice(0, areas.length), [areas.length])

  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    // Made here, not during rendering: React runs this effect twice in development, and a URL revoked by the first run is dead for the second (Chrome then fails to load it).
    const url = file ? URL.createObjectURL(file) : (product?.sourceUrl ?? "")
    const image = new Image()

    image.onload = () => {
      const size = workingSize(image.naturalWidth, image.naturalHeight)
      const canvas = base.current
      const top = overlay.current

      if (!canvas || !top) {
        return
      }

      canvas.width = top.width = size.width
      canvas.height = top.height = size.height

      const context = canvas.getContext("2d", { willReadFrequently: true })!

      context.drawImage(image, 0, 0, size.width, size.height)
      pixels.current = context.getImageData(0, 0, size.width, size.height)
      photo.current = image
      setReady(true)
    }
    image.onerror = () => {
      toast.error(file ? MESSAGES.wrongFileType : MESSAGES.productPhotoFailed)
      closeRef.current()
    }
    image.src = url

    return () => {
      // A load still running when this effect is undone (React runs it twice in development) must not report an error.
      image.onload = null
      image.onerror = null
      if (file) {
        URL.revokeObjectURL(url)
      }
    }
    // The photo is loaded once per dialog: a product being changed keeps its photo address.
  }, [file, product?.sourceUrl])

  const redraw = () => {
    const canvas = overlay.current
    const context = canvas?.getContext("2d")

    if (canvas && context) {
      paintRects(context, canvas, areas.map((a) => a.rect), colors, active)
    }
  }

  useEffect(redraw)

  const update = (index: number, change: Partial<Area>) => {
    setAreas((all) => all.map((area, i) => (i === index ? { ...area, ...change } : area)))
  }

  const pointAt = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()

    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
  }

  const draw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const from = drag.current
    const rect = from ? rectBetween(from, pointAt(event)) : null

    if (rect) {
      update(active, { rect })
    }
  }

  const finish = () => {
    const picture = pixels.current
    const rect = areas[active]?.rect

    drag.current = null

    if (picture && rect && !touched.has(active)) {
      update(active, { color: averageColor(picture, rect) })
    }
  }

  const addArea = () => {
    setAreas((all) => [...all, newArea()])
    setActive(areas.length)
    setStep(0)
  }

  const removeArea = (index: number) => {
    setAreas((all) => all.filter((_, i) => i !== index))
    setTouched((all) => new Set([...all].filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))))
    setActive(Math.max(0, Math.min(active, areas.length - 2)))
  }

  const suggest = async () => {
    const image = photo.current
    const planId = useBuilderStore.getState().plan?.id
    const target = active
    const rect = areas[target]?.rect
    const crop = image && rect ? await cropRect(image, rect) : null

    if (!crop || !planId) {
      toast.error(MESSAGES.productSuggestNeedsMark)

      return
    }

    try {
      const suggestion = await suggestProduct.mutateAsync({ planId, image: crop })

      // The user may have switched to another part, or removed this one, while the AI was reading: the answer goes to the part it was asked about.
      setAreas((all) => all.map((area, i) => (i === target && area.rect === rect ? { ...area, ...suggestion } : area)))
      setTouched((all) => new Set(all).add(target))
      toast.success(MESSAGES.productSuggested)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const submit = async () => {
    const image = photo.current

    if (!image) {
      return
    }

    const products: NewProduct[] = []
    const source = product && product.sourceUrl !== product.imageUrl ? undefined : ((await wholePhoto(image)) ?? undefined)

    for (let i = 0; i < areas.length; i++) {
      // Only public catalog fields may leave this plan.
      const { rect, name, category, shape, width, depth, height, color, material, notes } = areas[i]
      const fields = { name, category, shape, width, depth, height, color, material, notes }
      const label = fields.name.trim()

      if (!label) {
        toast.error(MESSAGES.productNeedsName)
        setActive(i)
        setStep(0)

        return
      }

      if ([fields.width, fields.depth, fields.height].some((side) => !(side >= PRODUCTS.size.min && side <= PRODUCTS.size.max))) {
        toast.error(MESSAGES.productNeedsSize(label))
        setActive(i)
        setStep(0)

        return
      }

      const crop = rect ? await cropRect(image, rect) : null

      if (!rect || !crop) {
        toast.error(MESSAGES.productNeedsMark(label))
        setActive(i)
        setStep(0)

        return
      }

      products.push({ ...fields, name: label, image: crop, source, selectionX: rect.x, selectionY: rect.y, selectionWidth: rect.width, selectionHeight: rect.height, material: fields.material.trim(), notes: fields.notes.trim() })
    }

    setPending(true)

    try {
      if (product) {
        const saved = await saveProduct.mutateAsync({ id: product.id, product: products[0] })

        toast.success(MESSAGES.productSaved)
        onSaved?.(saved, areas[0].photoInstructions?.trim() ?? "")
      } else {
        const shared = await share.mutateAsync(products)
        const { add } = useBuilderStore.getState()

        // The 3D view knows the new images before the objects stand in the room.
        setProductImages(shared)
        shared.forEach((made, index) => add(toCatalogObject(made), undefined, undefined, { photoInstructions: areas[index].photoInstructions?.trim() || null }))
        toast.success(MESSAGES.productAdded(shared.length))
      }

      onClose()
    } catch (error) {
      const shared = (error as { shared?: UploadedProduct[] }).shared ?? []

      toast.error(shared.length > 0 ? MESSAGES.productShareFailed(shared.length, errorMessage(error)) : errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const area = areas[active]
  const setSize = (key: "width" | "depth" | "height", value: string) => {
    const number = Number(value)

    update(active, { [key]: Number.isFinite(number) ? number : 0 })
  }

  return (
    <ScreenLayout
      title={product ? t("builder.editProduct") : t("builder.uploadProducts")}
      description={t("builder.drawARectangleRound")}
      data-mark-screen
      actions={
        <>
          <Button variant="outline" onClick={onClose} disabled={pending}>{t("builder.cancel")}</Button>
          <Button once disabled={!ready || pending} onClick={submit} data-share-products>
            {pending ? t("auth.saving") : product ? t("builder.save") : areas.length === 1 ? t("builder.add") : t("builder.addProducts", { count: areas.length })}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        <section className="space-y-3 lg:sticky lg:top-4">
          <p className="text-sm font-medium">{t("builder.markTheProducts")}</p>
          <div className="flex flex-wrap items-center gap-2">
            {areas.map((_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setActive(index)}
                aria-pressed={active === index}
                data-mark-part={index + 1}
                className={cn("flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm", active === index ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}
              >
                <span className="size-3 rounded-full" style={{ backgroundColor: MARK_COLORS[index] }} />
                {areas[index].name.trim() || t("builder.productN", { n: index + 1 })}
              </button>
            ))}
            {!product && areas.length < PRODUCTS.maxAreas && (
              <Button variant="outline" size="sm" onClick={addArea} data-mark-add>
                <PlusIcon data-icon="inline-start" />
                {t("builder.addAnother")}
              </Button>
            )}
            <span className="ml-auto text-xs text-muted-foreground">Drag on the photo to mark {areas[active]?.name.trim() || `product ${active + 1}`}</span>
          </div>
          <div className="relative mx-auto w-full overflow-hidden rounded-xl border bg-muted">
            <canvas ref={base} className="block h-auto w-full" />
            <canvas
              ref={overlay}
              className="absolute inset-0 h-full w-full touch-none cursor-crosshair"
              data-mark-canvas
              data-mark-rect={areas[active]?.rect ? JSON.stringify(areas[active].rect) : ""}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId)
                drag.current = pointAt(event)
              }}
              onPointerMove={draw}
              onPointerUp={finish}
              onPointerCancel={finish}
            />
            {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">{t("builder.loadingThePhoto")}</div>}
          </div>
        </section>

        {area && (
          <section className="space-y-3 border-t pt-5 lg:border-t-0 lg:pt-0" data-mark-fields>
            <EditorSteps label={t("builder.uploadSettings")} active={step} onStep={setStep} steps={[
              { title: t("builder.stepProduct"), body: (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">{t("builder.productDetails")}</p>
                    <Button variant="outline" size="sm" onClick={suggest} disabled={!ready || pending || suggestProduct.isPending} data-suggest-details>
                      {suggestProduct.isPending ? <SwatchFan icon="inline-start" /> : <SparklesIcon data-icon="inline-start" />}
                      {t("builder.suggestDetails")}
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-xs text-muted-foreground sm:col-span-2">
                      {t("builder.name")}
                      <Input value={area.name} maxLength={PRODUCTS.name} placeholder={t("builder.walnutSideboard")} onChange={(e) => update(active, { name: e.target.value })} data-product-name />
                    </label>
                    <label className="grid gap-1 text-xs text-muted-foreground">
                      {t("builder.category")}
                      <NativeSelect value={area.category} onChange={(e) => update(active, { category: e.target.value as ProductCategory })} data-product-category>
                        {Object.values(PRODUCT_CATEGORY).map((value) => <option key={value} value={value}>{PRODUCT_CATEGORY_NAMES[value]}</option>)}
                      </NativeSelect>
                    </label>
                    <label className="grid gap-1 text-xs text-muted-foreground">
                      {t("builder.whereItGoes")}
                      <NativeSelect value={area.shape} onChange={(e) => update(active, { shape: e.target.value as ItemShape })}>
                        {PRODUCT_PLACEMENTS.map((place) => <option key={place.shape} value={place.shape}>{place.label}</option>)}
                      </NativeSelect>
                    </label>
                    <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                      {(["width", "depth", "height"] as const).map((key) => (
                        <label key={key} className="grid gap-1 text-xs text-muted-foreground">
                          {key[0].toUpperCase() + key.slice(1)} (cm)
                          <Input type="number" inputMode="decimal" min={PRODUCTS.size.min} max={PRODUCTS.size.max} value={area[key]} onChange={(e) => setSize(key, e.target.value)} data-product-size={key} />
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              ) },
              { title: t("builder.stepFinish"), body: (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs text-muted-foreground">
                    {t("builder.color")}
                    <span className="flex items-center gap-2">
                      <input
                        type="color"
                        value={area.color.toLowerCase()}
                        aria-label={t("builder.color")}
                        className="h-10 w-14 cursor-pointer rounded-lg border bg-background p-1"
                        onChange={(e) => { update(active, { color: e.target.value.toUpperCase() }); setTouched((all) => new Set(all).add(active)) }}
                      />
                      <span className="text-sm text-foreground">{area.color}</span>
                    </span>
                  </label>
                  <label className="grid gap-1 text-xs text-muted-foreground">
                    Material (optional)
                    <Input value={area.material} maxLength={PRODUCTS.material} placeholder={t("builder.oakLinen")} onChange={(e) => update(active, { material: e.target.value })} />
                  </label>
                  <label className="grid gap-1 text-xs text-muted-foreground sm:col-span-2">
                    Public notes (optional)
                    <Textarea value={area.notes} maxLength={PRODUCTS.notes} rows={2} className="min-h-16" placeholder={t("builder.brandStoreAnythingOthers")} onChange={(e) => update(active, { notes: e.target.value })} />
                  </label>
                </div>
              ) },
              { title: t("builder.stepPhoto"), body: <PhotoInstructions value={area.photoInstructions} onChange={(photoInstructions) => update(active, { photoInstructions })} /> },
            ]} />
            {!product && areas.length > 1 && (
              <Button variant="ghost" size="sm" onClick={() => removeArea(active)} className="text-destructive" data-mark-remove>
                <Trash2Icon data-icon="inline-start" />
                {t("builder.removeThisProduct")}
              </Button>
            )}
          </section>
        )}

      </div>

    </ScreenLayout>
  )
}
