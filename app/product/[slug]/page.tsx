"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { apiFetch, formatDZD, Product } from "@/lib/api"
import { addToCart } from "@/lib/cart"
import { Check, Minus, Plus, ShoppingBag, ArrowLeft } from "lucide-react"

function renderRichDescription(raw: string): string {
  const trimmed = raw.trim()
  if (/<[a-z][\s\S]*>/i.test(trimmed)) {
    return trimmed
  }
  return trimmed
    .replace(/^### (.+)$/gm, '<h3 class="font-serif text-lg text-[#f7f1e7] mt-3 mb-1">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="font-serif text-xl text-[#f7f1e7] mt-4 mb-1">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="font-serif text-2xl text-[#d8b36a] mt-4 mb-2">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-[#f7f1e7] font-semibold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/\n/g, "<br />")
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>()
  const router = useRouter()
  const slug = params?.slug

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [activeImage, setActiveImage] = useState("")
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({})
  const [quantity, setQuantity] = useState(1)
  const [addedFeedback, setAddedFeedback] = useState(false)
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    apiFetch<{ product: Product }>(`/products/${slug}/`)
      .then((res) => {
        const p = res.product
        setProduct(p)
        const imgs = p.images?.length ? p.images : p.image ? [p.image] : []
        setActiveImage(imgs[0] || "/placeholder.jpg")

        const defaults: Record<string, string> = {}
        Object.entries(p.specifications || {}).forEach(([k, vals]) => {
          if (Array.isArray(vals) && vals.length > 0) {
            defaults[k] = vals[0]
          }
        })
        setSelectedSpecs(defaults)
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [slug])

  const handleAddToCart = (redirectCheckout = false) => {
    if (!product) return
    addToCart({
      product_id: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      quantity,
      image: activeImage || product.image || "/placeholder.jpg",
      selected_specs: selectedSpecs,
    })
    if (redirectCheckout) {
      router.push("/checkout")
      return
    }
    setAddedFeedback(true)
    setTimeout(() => setAddedFeedback(false), 2500)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 animate-pulse">
          <div className="h-4 w-32 rounded bg-[#d8b36a]/10 mb-8" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="aspect-[4/5] rounded-2xl bg-[#17120f] border border-[#d8b36a]/15" />
            <div className="space-y-4">
              <div className="h-3 w-24 rounded bg-[#d8b36a]/10" />
              <div className="h-10 w-3/4 rounded bg-[#d8b36a]/10" />
              <div className="h-8 w-40 rounded bg-[#d8b36a]/10" />
              <div className="h-24 w-full rounded bg-[#d8b36a]/5" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (notFound || !product) {
    return (
      <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7] flex flex-col items-center justify-center px-6 text-center">
        <img src="/logo.png" alt="Ziri" className="h-24 w-auto object-contain -my-2 mb-2" />
        <h1 className="font-serif text-4xl text-[#d8b36a]">Piece not found</h1>
        <p className="text-sm text-[#dabf8f] mt-2">
          This item is no longer available in the Ziri collection.
        </p>
        <Link
          href="/products"
          className="mt-6 px-6 py-2.5 rounded-xl bg-[#d8b36a] text-[#120e0b] text-sm font-semibold hover:bg-[#e5c37d] transition"
        >
          Back to collection
        </Link>
      </div>
    )
  }

  const gallery = product.images?.length
    ? product.images
    : product.image
      ? [product.image]
      : ["/placeholder.jpg"]

  const discount =
    product.original_price && product.original_price > product.price
      ? Math.round((1 - product.price / product.original_price) * 100)
      : null

  return (
    <div className="min-h-screen bg-[#0d0b09] bg-[radial-gradient(ellipse_at_top_right,_rgba(216,179,106,0.14),_transparent_55%)] text-[#f7f1e7]">
      <header className="sticky top-0 z-30 border-b border-[#d8b36a]/20 bg-[#0d0b09]/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
          {/* The wordmark is already inside logo.png, so no duplicate text next to it */}
          <Link href="/" aria-label="Ziri home" className="flex items-center">
            <img src="/logo.png" alt="Ziri" className="h-20 md:h-24 w-auto object-contain -my-3" />
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <Link href="/products" className="text-[#dabf8f] hover:text-[#d8b36a] transition">
              Shop
            </Link>
            <Link
              href="/cart"
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#d8b36a]/30 text-[#d8b36a] hover:bg-[#d8b36a]/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a]"
            >
              <ShoppingBag className="w-4 h-4" />
              Cart
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-16">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-sm text-[#dabf8f] hover:text-[#d8b36a] transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to collection
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
          {/* Images: stays in view while the details scroll on desktop */}
          <div className="space-y-4 md:sticky md:top-28 md:self-start">
            <div
              className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#17120f] border border-[#d8b36a]/20 relative md:cursor-zoom-in"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const x = ((e.clientX - rect.left) / rect.width) * 100
                const y = ((e.clientY - rect.top) / rect.height) * 100
                setZoomPos({ x, y })
              }}
              onMouseLeave={() => setZoomPos(null)}
            >
              <img
                src={activeImage}
                alt={product.name}
                style={
                  zoomPos
                    ? { transform: "scale(2)", transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` }
                    : undefined
                }
                className="w-full h-full object-cover transition-transform duration-150 ease-out"
              />
              {!zoomPos && (
                <span className="hidden md:block absolute bottom-3 right-3 text-xs px-2.5 py-1 rounded-full bg-[#0d0b09]/75 text-[#dabf8f] border border-[#d8b36a]/30 pointer-events-none">
                  Hover to zoom
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {gallery.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Show image ${idx + 1}`}
                    onClick={() => setActiveImage(img)}
                    className={`w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden border-2 transition shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a] ${
                      activeImage === img
                        ? "border-[#d8b36a]"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-7">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-[#dabf8f]">{product.category_name}</span>
                {product.badge && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#d8b36a]/15 text-[#d8b36a] border border-[#d8b36a]/30">
                    {product.badge}
                  </span>
                )}
              </div>
              <h1 className="font-serif text-4xl md:text-5xl text-[#f7f1e7] mt-2 leading-tight">
                {product.name}
              </h1>
              <div className="flex flex-wrap items-baseline gap-3 mt-4">
                <span className="font-serif text-3xl text-[#d8b36a]">
                  {formatDZD(product.price)}
                </span>
                {product.original_price && (
                  <span className="text-sm text-[#dabf8f]/60 line-through">
                    {formatDZD(product.original_price)}
                  </span>
                )}
                {discount !== null && discount > 0 && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#c4302b] text-white">
                    -{discount}%
                  </span>
                )}
              </div>
            </div>

            {product.description && (
              <div
                className="text-[15px] text-[#f7f1e7]/80 leading-relaxed max-w-prose space-y-2"
                dangerouslySetInnerHTML={{ __html: renderRichDescription(product.description) }}
              />
            )}

            {/* Dynamic Category Specifications */}
            {Object.entries(product.specifications || {}).map(([specName, options]) => (
              <div key={specName} className="space-y-2.5">
                <span className="text-sm text-[#dabf8f] block capitalize">
                  {specName}: <strong className="text-[#f7f1e7] font-medium">{selectedSpecs[specName]}</strong>
                </span>
                <div className="flex flex-wrap gap-2">
                  {(Array.isArray(options) ? options : []).map((opt) => {
                    const active = selectedSpecs[specName] === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedSpecs({ ...selectedSpecs, [specName]: opt })
                          const variantImg =
                            product.spec_images?.[`${specName}:${opt}`] ||
                            product.spec_images?.[opt]
                          if (variantImg) {
                            setActiveImage(variantImg)
                          }
                        }}
                        className={`min-w-[3rem] px-4 py-2.5 rounded-xl text-sm border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a] ${
                          active
                            ? "bg-[#d8b36a] text-[#120e0b] border-[#d8b36a] font-semibold"
                            : "bg-[#17120f] border-[#d8b36a]/30 text-[#f7f1e7] hover:border-[#d8b36a]"
                        }`}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            {/* Quantity */}
            <div className="space-y-2.5">
              <span className="text-sm text-[#dabf8f] block">
                Quantity{" "}
                <span
                  className={
                    product.stock > 0 && product.stock <= 5 ? "text-[#e0524c]" : "text-[#dabf8f]/70"
                  }
                >
                  ({product.stock > 0 && product.stock <= 5 ? `only ${product.stock} left` : `${product.stock} in stock`})
                </span>
              </span>
              <div className="inline-flex items-center bg-[#17120f] border border-[#d8b36a]/30 rounded-xl">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 text-[#dabf8f] hover:text-[#f7f1e7] disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-medium" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={quantity >= Math.max(1, product.stock)}
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="p-3 text-[#dabf8f] hover:text-[#f7f1e7] disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Action Buttons: pinned to the bottom of the screen on mobile */}
            <div className="sticky bottom-0 z-20 -mx-4 px-4 py-3 bg-[#0d0b09]/95 backdrop-blur border-t border-[#d8b36a]/20 sm:-mx-6 sm:px-6 md:static md:mx-0 md:px-0 md:py-0 md:pt-2 md:bg-transparent md:backdrop-blur-none md:border-0">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={() => handleAddToCart(false)}
                  aria-live="polite"
                  className="flex-1 py-3.5 px-6 rounded-xl bg-[#d8b36a] text-[#120e0b] font-semibold text-sm hover:bg-[#e5c37d] transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0b09]"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to cart
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      {product.stock === 0 ? "Out of stock" : "Add to cart"}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={() => handleAddToCart(true)}
                  className="flex-1 py-3.5 px-6 rounded-xl border border-[#d8b36a] text-[#d8b36a] font-semibold text-sm hover:bg-[#d8b36a]/10 transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a]"
                >
                  Buy now
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}