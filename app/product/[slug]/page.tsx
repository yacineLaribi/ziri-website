"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { apiFetch, formatDZD, Product } from "@/lib/api"
import { addToCart } from "@/lib/cart"
import { Check, Minus, Plus, ShoppingBag, ArrowLeft } from "lucide-react"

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
      <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7] flex items-center justify-center">
        <p className="text-xs uppercase tracking-[0.22em] text-[#dabf8f]">Loading piece...</p>
      </div>
    )
  }

  if (notFound || !product) {
    return (
      <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7] flex flex-col items-center justify-center px-6 text-center">
        <img src="/logo.png" alt="Ziri logo" className="h-14 w-auto mb-4" />
        <h1 className="font-serif text-4xl text-[#d8b36a]">Piece Not Found</h1>
        <p className="text-sm text-[#dabf8f] mt-2">
          This item is no longer available in the Ziri collection.
        </p>
        <Link
          href="/products"
          className="mt-6 px-6 py-2.5 rounded-xl bg-[#d8b36a] text-[#120e0b] text-sm font-semibold"
        >
          Back to Collection
        </Link>
      </div>
    )
  }

  const gallery = product.images?.length
    ? product.images
    : product.image
      ? [product.image]
      : ["/placeholder.jpg"]

  return (
    <div className="min-h-screen bg-[#0d0b09] bg-[radial-gradient(ellipse_at_top_right,_rgba(216,179,106,0.14),_transparent_55%)] text-[#f7f1e7]">
      <header className="border-b border-[#d8b36a]/20 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <Link href="/" className="flex items-center gap-3">
          <img src="/logo.png" alt="Ziri logo" className="h-10 w-auto" />
          <span className="font-serif text-xl tracking-wider">ZIRI</span>
        </Link>
        <div className="flex items-center gap-5 text-sm">
          <Link href="/products" className="text-[#dabf8f] hover:text-[#d8b36a]">
            Shop
          </Link>
          <Link
            href="/cart"
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#d8b36a]/30 text-[#d8b36a] hover:bg-[#d8b36a]/10"
          >
            <ShoppingBag className="w-4 h-4" />
            Cart
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#dabf8f] hover:text-[#d8b36a] mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {product.category_name || "Collection"}
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* Images */}
          <div className="space-y-4">
            <div
              className="aspect-[4/5] rounded-2xl overflow-hidden bg-[#17120f] border border-[#d8b36a]/20 relative cursor-zoom-in"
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
                <span className="absolute bottom-3 right-3 text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#0d0b09]/75 text-[#dabf8f] border border-[#d8b36a]/30 pointer-events-none">
                  Hover to zoom
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-3 overflow-x-auto">
                {gallery.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`w-20 h-24 rounded-xl overflow-hidden border transition shrink-0 ${
                      activeImage === img
                        ? "border-[#d8b36a]"
                        : "border-[#d8b36a]/20 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="text-xs uppercase tracking-[0.2em] text-[#dabf8f]">
                  {product.category_name}
                </span>
                {product.badge && (
                  <span className="text-[10px] uppercase px-2.5 py-0.5 rounded-full bg-[#d8b36a]/20 text-[#d8b36a] border border-[#d8b36a]/30">
                    {product.badge}
                  </span>
                )}
              </div>
              <h1 className="font-serif text-4xl text-[#f7f1e7] mt-2">{product.name}</h1>
              <div className="flex items-baseline gap-3 mt-3">
                <span className="font-serif text-3xl text-[#d8b36a]">
                  {formatDZD(product.price)}
                </span>
                {product.original_price && (
                  <span className="text-sm text-[#dabf8f]/60 line-through">
                    {formatDZD(product.original_price)}
                  </span>
                )}
              </div>
            </div>

            {product.description && (
              <p className="text-sm text-[#f7f1e7]/80 leading-relaxed">{product.description}</p>
            )}

            {/* Dynamic Category Specifications */}
            {Object.entries(product.specifications || {}).map(([specName, options]) => (
              <div key={specName} className="space-y-2">
                <span className="text-xs uppercase tracking-wider text-[#dabf8f] block">
                  {specName}: <strong className="text-[#f7f1e7]">{selectedSpecs[specName]}</strong>
                </span>
                <div className="flex flex-wrap gap-2">
                  {(Array.isArray(options) ? options : []).map((opt) => {
                    const active = selectedSpecs[specName] === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedSpecs({ ...selectedSpecs, [specName]: opt })}
                        className={`px-4 py-2 rounded-xl text-xs border transition ${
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
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-wider text-[#dabf8f] block">
                Quantity ({product.stock} in stock)
              </span>
              <div className="inline-flex items-center bg-[#17120f] border border-[#d8b36a]/30 rounded-xl">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 text-[#dabf8f] hover:text-[#f7f1e7]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="p-3 text-[#dabf8f] hover:text-[#f7f1e7]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => handleAddToCart(false)}
                className="flex-1 py-3.5 px-6 rounded-xl bg-[#d8b36a] text-[#120e0b] font-semibold text-sm hover:bg-[#e5c37d] transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    Added to Cart
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => handleAddToCart(true)}
                className="flex-1 py-3.5 px-6 rounded-xl border border-[#d8b36a] text-[#d8b36a] font-semibold text-sm hover:bg-[#d8b36a]/10 transition disabled:opacity-50"
              >
                Buy Now
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
