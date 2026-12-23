"use client"

import Link from "next/link"
import { useState } from "react"
import { Plus, Star as StarIcon } from "lucide-react"
import { useAdmin } from "@/components/admin/data"
import { Empty, PageHeader, SearchInput, Thumb } from "@/components/admin/ui"
import { button } from "@/components/ui/button"
import { Select } from "@/components/ui/field"
import { formatDZD } from "@/lib/format"
import { matchesQuery } from "@/lib/search"
import { cn } from "@/lib/utils"

export default function ProductsAdminPage() {
  const { products, categories, stats } = useAdmin()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const [stock, setStock] = useState("")
  const low = stats.low_stock_threshold

  const shown = products.filter(
    (p) =>
      (!query || matchesQuery(p, query)) &&
      (!category || String(p.category_id) === category) &&
      (!stock || (stock === "out" ? p.stock === 0 : p.stock <= low)),
  )

  return (
    <>
      <PageHeader title="Products" description="Everything customers can buy.">
        <Link href="/admin/products/new" className={button({ size: "sm" })}>
          <Plus className="size-4" /> New product
        </Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput
          aria-label="Search products"
          placeholder="Search products"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full sm:w-72"
        />
        <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 w-auto text-sm">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Stock" value={stock} onChange={(e) => setStock(e.target.value)} className="h-10 w-auto text-sm">
          <option value="">Any stock</option>
          <option value="low">Low stock</option>
          <option value="out">Sold out</option>
        </Select>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-paper">
        {shown.length === 0 ? (
          <Empty>{products.length ? "No products match." : "Add your first product to open the store."}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {shown.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-chalk">
                  <Thumb src={p.image} className="h-16 w-13" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="truncate">{p.name}</span>
                      {p.is_featured && (
                        <StarIcon className="size-3.5 shrink-0 fill-gold text-gold" aria-label="Featured" />
                      )}
                    </span>
                    <span className="text-xs text-muted">
                      {p.category_name}
                      {p.badge && ` · ${p.badge}`} · {p.sold} sold
                    </span>
                    <span className={cn("block text-xs sm:hidden", p.stock <= low ? "font-semibold text-star" : "text-muted")}>
                      {p.stock ? `${p.stock} in stock` : "Sold out"}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "hidden w-24 text-right text-sm sm:block",
                      p.stock <= low ? "font-semibold text-star" : "text-muted",
                    )}
                  >
                    {p.stock ? `${p.stock} in stock` : "Sold out"}
                  </span>
                  <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatDZD(p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
