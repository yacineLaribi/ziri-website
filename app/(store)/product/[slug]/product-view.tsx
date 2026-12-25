"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Plus } from "lucide-react"
import { Loader } from "@/components/brand/logo"
import { DeliveryPicker } from "@/components/store/delivery-picker"
import { ProductGrid } from "@/components/store/product-card"
import { Quantity } from "@/components/store/quantity"
import { RichText } from "@/components/store/rich-text"
import { LoadError, Message } from "@/components/store/states"
import { button } from "@/components/ui/button"
import type { Product } from "@/lib/api"
import { addToCart, MAX_QUANTITY, useCart } from "@/lib/cart"
import { formatDZD } from "@/lib/format"
import { discountPercent, gallery, sortOptions, variantImage } from "@/lib/product"
import { openPanel, useCatalog } from "@/lib/store"
import { Gallery } from "./gallery"
import { OptionGroup } from "./options"

export function ProductView({ slug }: { slug: string }) {
  const { data, error, loading, reload } = useCatalog()
  const product = data?.products.find((p) => p.slug === slug)

  if (product) return <Details product={product} catalogue={data!.products} />
  if (loading) return <Loader />
  if (error) return <LoadError message={error} retry={reload} />
  return (
    <Message title="This piece is gone" body="It's no longer part of the collection.">
      <Link href="/products" className={button()}>
        See what's new
      </Link>
    </Message>
  )
}

/** Preselect options with a single value, and any named in the link (?Colorway=NavyBlue). The rest is the customer's call. */
function initialChoice(product: Product) {
  // Runs in the browser only: the catalogue is never part of the server-rendered page.
  const linked = new URLSearchParams(window.location.search)
  return Object.fromEntries(
    Object.entries(product.specifications || {}).flatMap(([name, values]) => {
      const value = values.length === 1 ? values[0] : linked.get(name)
      return value && values.includes(value) ? [[name, value]] : []
    }),
  )
}

/** The photo of the chosen variant, for the bag. */
function chosenImage(product: Product, choice: Record<string, string>) {
  for (const [name, value] of Object.entries(choice)) {
    const image = variantImage(product, name, value)
    if (image) return image
  }
  return gallery(product)[0]
}

function Details({ product, catalogue }: { product: Product; catalogue: Product[] }) {
  const router = useRouter()
  const { items } = useCart()
  const [choice, setChoice] = useState(() => initialChoice(product))
  const [image, setImage] = useState(() => chosenImage(product, choice))
  const [quantity, setQuantity] = useState(1)
  const [missing, setMissing] = useState("")
  const [showBar, setShowBar] = useState(false)
  const actions = useRef<HTMLDivElement>(null)

  // Offer a pinned buy bar once the main buttons have scrolled out of view.
  useEffect(() => {
    const node = actions.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setShowBar(!entry.isIntersecting))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const groups = Object.entries(product.specifications || {}).filter(([, values]) => values.length)
  const images = [...new Set(gallery(product))]
  const discount = discountPercent(product)
  const inBag = items.filter((i) => i.product_id === product.id).reduce((sum, i) => sum + i.quantity, 0)
  const available = Math.max(0, product.stock - inBag)
  const soldOut = product.stock === 0
  const blocked = soldOut || available === 0
  const count = Math.min(quantity, Math.max(1, available))
  const addLabel = soldOut ? "Sold out" : available === 0 ? "All stock is in your bag" : "Add to bag"

  const select = (name: string, value: string) => {
    setChoice({ ...choice, [name]: value })
    setMissing("")
    const variant = variantImage(product, name, value)
    if (variant) setImage(variant)
  }

  const add = (buyNow: boolean) => {
    const unset = groups.find(([name]) => !choice[name])
    if (unset) {
      setMissing(unset[0])
      document.getElementById(`option-${unset[0]}`)?.scrollIntoView({ block: "center", behavior: "smooth" })
      return
    }
    addToCart({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      quantity: count,
      image: chosenImage(product, choice),
      selected_specs: choice,
      max: product.stock,
    })
    setQuantity(1)
    if (buyNow) router.push("/checkout")
    else openPanel("bag")
  }

  const sameCategory = catalogue.filter((p) => p.id !== product.id && p.category_id === product.category_id)
  const others = catalogue.filter((p) => p.id !== product.id && p.category_id !== product.category_id)
  const related = [...sameCategory, ...others].slice(0, 4)

  return (
    <div className="wrap pb-20 pt-4 sm:pt-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-[13px] text-muted">
        <Link href="/products" className="hover:text-ink">
          Collection
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/products?category=${product.category_slug}`} className="hover:text-ink">
          {product.category_name}
        </Link>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Gallery images={images} active={image} onChange={setImage} alt={product.name} />
        </div>

        <div className="max-w-xl animate-rise space-y-9 lg:pt-4">
          <header>
            {product.badge && <p className="mb-4 w-fit rounded-full bg-star px-3 py-1 text-xs font-semibold text-white">{product.badge}</p>}
            <h1 className="display text-wrap text-[clamp(2.4rem,4vw,4rem)]">{product.name}</h1>
            <p className="mt-4 flex flex-wrap items-baseline gap-3 text-2xl tabular-nums">
              <span className={discount ? "text-star" : undefined}>{formatDZD(product.price)}</span>
              {discount > 0 && (
                <>
                  <s className="text-base text-muted">{formatDZD(product.original_price!)}</s>
                  <span className="text-sm font-semibold text-star">-{discount}%</span>
                </>
              )}
            </p>
          </header>

          {groups.map(([name, values]) => (
            <OptionGroup
              key={name}
              product={product}
              name={name}
              values={sortOptions(values)}
              selected={choice[name]}
              missing={missing === name}
              onSelect={(value) => select(name, value)}
            />
          ))}

          <div ref={actions} className="space-y-3">
            <div className="flex gap-3">
              {!blocked && (
                <Quantity
                  label={product.name}
                  value={count}
                  max={Math.min(available, MAX_QUANTITY)}
                  onChange={setQuantity}
                />
              )}
              <button
                type="button"
                disabled={blocked}
                onClick={() => add(false)}
                className={button({ size: "lg", className: "flex-1" })}
              >
                {addLabel}
              </button>
            </div>
            {!blocked && (
              <button
                type="button"
                onClick={() => add(true)}
                className={button({ variant: "outline", size: "lg", className: "w-full" })}
              >
                Buy now
              </button>
            )}
            <p className="text-[13px] text-muted">
              {!soldOut && product.stock <= 5 && <strong className="text-star">Only {product.stock} left. </strong>}
              Pay in cash when your order arrives.
            </p>
          </div>

          <div className="border-y border-line py-5">
            <DeliveryPicker id="product-wilaya" />
          </div>

          <div className="divide-y divide-line border-b border-line">
            {product.description && (
              <Disclosure title="About this piece" open>
                <RichText text={product.description} />
              </Disclosure>
            )}
            <Disclosure title="Delivery & payment">
              <p>
                We deliver to all 69 wilayas. You pay the piece and the delivery in cash when it arrives. After
                ordering, you can follow it on the{" "}
                <Link href="/track" className="text-ink underline underline-offset-4">
                  tracking page
                </Link>
                .
              </p>
            </Disclosure>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-28">
          <h2 className="display mb-8 text-4xl sm:text-5xl">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}

      {showBar && !blocked && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur animate-in slide-in-from-bottom lg:hidden">
          <img src={chosenImage(product, choice)} alt="" className="h-12 w-10 bg-sand object-cover" />
          <p className="min-w-0 flex-1 text-sm">
            <span className="block truncate font-medium">{product.name}</span>
            <span className="tabular-nums text-muted">{formatDZD(product.price)}</span>
          </p>
          <button type="button" onClick={() => add(false)} className={button()}>
            Add to bag
          </button>
        </div>
      )}
    </div>
  )
}

function Disclosure({ title, open, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-clip details-content:transition-[height,content-visibility] details-content:duration-500 details-content:ease-out-soft details-content:[transition-behavior:allow-discrete] open:details-content:h-auto">
      <summary className="flex list-none items-center justify-between py-5 text-base font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <Plus className="size-4 transition-transform group-open:rotate-45" />
      </summary>
      <div className="pb-5 text-[15px] leading-relaxed text-muted">{children}</div>
    </details>
  )
}
