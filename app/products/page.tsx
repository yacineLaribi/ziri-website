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
      <header className="border-b border-[#d8b36a]/20 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <Link href="/" className="flex items-center gap-3">
          <img src="/logo.png" alt="Ziri logo" className="h-10 w-auto" />
          <div>
            <span className="font-serif text-xl tracking-wider block leading-none">ZIRI</span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#dabf8f]">
              Born under the Algerian moon
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/admin" className="text-[#dabf8f] hover:text-[#d8b36a]">
            Admin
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

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-[0.22em] text-[#dabf8f]">
              The Collection
            </span>
            <h1 className="font-serif text-4xl mt-1">All Pieces</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#dabf8f] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search pieces..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-[#17120f] border border-[#d8b36a]/30 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-[#d8b36a]"
              />
            </div>

            <select
              value={maxPrice ?? ""}
              onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : null)}
              className="bg-[#17120f] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm text-[#f7f1e7]"
            >
              <option value="">Any Price</option>
              <option value="10000">Under 10,000 DA</option>
              <option value="20000">Under 20,000 DA</option>
              <option value="30000">Under 30,000 DA</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-xl text-xs uppercase tracking-wider border transition ${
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
              className={`px-4 py-2 rounded-xl text-xs uppercase tracking-wider border transition ${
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
          <p className="text-sm text-[#dabf8f]">Loading collection...</p>
        ) : filtered.length === 0 ? (
          <div className="bg-[#17120f] border border-[#d8b36a]/20 rounded-2xl p-10 text-center">
            <p className="text-sm text-[#dabf8f]">No pieces match your filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((product) => {
              const cover =
                product.image || (product.images?.length ? product.images[0] : "/placeholder.jpg")
              return (
                <Link
                  key={product.id}
                  href={`/product/${product.slug}`}
                  className="group bg-gradient-to-b from-[#1c1612] to-[#130f0c] border border-[#d8b36a]/25 rounded-2xl overflow-hidden hover:border-[#d8b36a] hover:-translate-y-1 hover:shadow-[0_12px_30px_-10px_rgba(216,179,106,0.22)] transition duration-300"
                >
                  <div className="aspect-[4/5] relative overflow-hidden bg-[#0d0b09]">
                    <img
                      src={cover}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    {product.badge && (
                      <span className="absolute top-3 left-3 text-[10px] uppercase px-2.5 py-1 rounded-full bg-[#0d0b09]/85 text-[#d8b36a] border border-[#d8b36a]/40">
                        {product.badge}
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    <span className="text-[10px] uppercase tracking-wider text-[#dabf8f]">
                      {product.category_name}
                    </span>
                    <h2 className="font-serif text-xl text-[#f7f1e7] mt-0.5 truncate">
                      {product.name}
                    </h2>
                    <div className="flex items-baseline gap-2 mt-1.5">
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
