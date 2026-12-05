"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { apiFetch, Category, formatDZD, Product } from "@/lib/api"
import { Search, ShoppingBag } from "lucide-react"

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [maxPrice, setMaxPrice] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([
      apiFetch<{ categories: Category[] }>("/categories/"),
      apiFetch<{ products: Product[] }>("/products/"),
    ])
      .then(([catRes, prodRes]) => {
        setCategories(catRes.categories)
        setProducts(prodRes.products)
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  const filtered = products.filter((p) => {
    if (selectedCategory !== "all" && p.category_slug !== selectedCategory) return false
    if (
      searchQuery &&
      !p.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !p.category_name.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false
    }
    if (maxPrice !== null && p.price > maxPrice) return false
    return true
  })

  return (
    <div className="min-h-screen bg-[#0d0b09] bg-[radial-gradient(ellipse_at_top,_rgba(216,179,106,0.14),_transparent_55%)] text-[#f7f1e7]">
      <header className="sticky top-0 z-30 border-b border-[#d8b36a]/20 bg-[#0d0b09]/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
          {/* The wordmark is already inside logo.png, so no duplicate text next to it */}
          <Link href="/" aria-label="Ziri home" className="flex items-center">
            <img
              src="/logo.png"
              alt="Ziri"
              className="h-20 md:h-24 w-auto object-contain -my-3"
            />
          </Link>
          <Link
            href="/cart"
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#d8b36a]/30 text-sm text-[#d8b36a] hover:bg-[#d8b36a]/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a]"
          >
            <ShoppingBag className="w-4 h-4" />
            Cart
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-serif italic text-[#dabf8f] text-lg">Born under the Algerian moon</p>
            <h1 className="font-serif text-4xl md:text-5xl mt-1">All pieces</h1>
            {!loading && (
              <p className="text-sm text-[#dabf8f]/70 mt-2">
                {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#dabf8f] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search pieces"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#17120f] border border-[#d8b36a]/30 rounded-xl pl-9 pr-4 py-2.5 text-sm placeholder:text-[#dabf8f]/50 focus:outline-none focus:border-[#d8b36a] focus:ring-1 focus:ring-[#d8b36a]"
              />
            </div>

            <select
              value={maxPrice ?? ""}
              onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : null)}
              className="w-full sm:w-auto bg-[#17120f] border border-[#d8b36a]/30 rounded-xl px-3 py-2.5 text-sm text-[#f7f1e7] focus:outline-none focus:border-[#d8b36a] focus:ring-1 focus:ring-[#d8b36a]"
            >
              <option value="">Any price</option>
              <option value="10000">Under 10,000 DA</option>
              <option value="20000">Under 20,000 DA</option>
              <option value="30000">Under 30,000 DA</option>
            </select>
          </div>
        </div>

        {/* Category pills: one scrollable row on mobile, wrapping on desktop */}
        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 md:flex-wrap md:overflow-visible pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-sm border transition ${
              selectedCategory === "all"
                ? "bg-[#d8b36a] text-[#120e0b] border-[#d8b36a] font-semibold"
                : "bg-[#17120f] border-[#d8b36a]/25 text-[#dabf8f] hover:border-[#d8b36a]"
            }`}
          >
            All ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-sm border transition ${
                selectedCategory === cat.slug
                  ? "bg-[#d8b36a] text-[#120e0b] border-[#d8b36a] font-semibold"
                  : "bg-[#17120f] border-[#d8b36a]/25 text-[#dabf8f] hover:border-[#d8b36a]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse bg-[#17120f] border border-[#d8b36a]/15 rounded-2xl overflow-hidden"
              >
                <div className="aspect-[4/5] bg-[#d8b36a]/5" />
                <div className="p-4 space-y-2">
                  <div className="h-2.5 w-1/3 rounded bg-[#d8b36a]/10" />
                  <div className="h-4 w-3/4 rounded bg-[#d8b36a]/10" />
                  <div className="h-3 w-1/2 rounded bg-[#d8b36a]/10" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#17120f] border border-[#d8b36a]/20 rounded-2xl p-10 text-center space-y-4">
            <p className="text-sm text-[#dabf8f]">No pieces match your filters.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all")
                setSearchQuery("")
                setMaxPrice(null)
              }}
              className="px-4 py-2 rounded-xl border border-[#d8b36a]/40 text-sm text-[#d8b36a] hover:bg-[#d8b36a]/10 transition"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {filtered.map((product) => {
              const cover =
                product.image || (product.images?.length ? product.images[0] : "/placeholder.jpg")
              const discount =
                product.original_price && product.original_price > product.price
                  ? Math.round((1 - product.price / product.original_price) * 100)
                  : null
              return (
                <Link
                  key={product.id}
                  href={`/product/${product.slug}`}
                  className="group bg-[#17120f] border border-[#d8b36a]/20 rounded-2xl overflow-hidden hover:border-[#d8b36a]/70 transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a]"
                >
                  <div className="aspect-[4/5] relative overflow-hidden bg-[#0d0b09]">
                    <img
                      src={cover}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    {product.badge && (
                      <span className="absolute top-2.5 left-2.5 text-[11px] px-2.5 py-1 rounded-full bg-[#0d0b09]/85 text-[#d8b36a] border border-[#d8b36a]/40">
                        {product.badge}
                      </span>
                    )}
                    {discount !== null && discount > 0 && (
                      <span className="absolute top-2.5 right-2.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#c4302b] text-white">
                        -{discount}%
                      </span>
                    )}
                  </div>
                  <div className="p-3 sm:p-4">
                    <span className="text-xs text-[#dabf8f]/80">{product.category_name}</span>
                    <h2 className="font-serif text-lg sm:text-xl text-[#f7f1e7] mt-0.5 truncate">
                      {product.name}
                    </h2>
                    <div className="flex flex-wrap items-baseline gap-x-2 mt-1.5">
                      <span className="text-sm font-semibold text-[#d8b36a]">
                        {formatDZD(product.price)}
                      </span>
                      {product.original_price && (
                        <span className="text-xs text-[#dabf8f]/60 line-through">
                          {formatDZD(product.original_price)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}