"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { X } from "lucide-react"
import { ProductGrid, ProductGridSkeleton } from "@/components/store/product-card"
import { LoadError, Message } from "@/components/store/states"
import { button } from "@/components/ui/button"
import type { Product } from "@/lib/api"
import { plural } from "@/lib/format"
import { matchesQuery } from "@/lib/search"
import { useCatalog } from "@/lib/store"
import { cn } from "@/lib/utils"

const sorts: Record<string, { label: string; compare?: (a: Product, b: Product) => number }> = {
  newest: { label: "Newest" }, // the API already returns newest first
  popular: { label: "Best selling", compare: (a, b) => b.sold - a.sold },
  "price-asc": { label: "Price: low to high", compare: (a, b) => a.price - b.price },
  "price-desc": { label: "Price: high to low", compare: (a, b) => b.price - a.price },
}

export function Collection() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const { data, error, reload } = useCatalog()

  const slug = params.get("category") ?? ""
  const query = params.get("q") ?? ""
  const sort = params.get("sort") ?? "newest"
  const inStock = params.get("stock") === "1"

  const category = data?.categories.find((c) => c.slug === slug)
  const tabs = data?.categories.filter((c) => c.product_count > 0) ?? []

  // Filters live in the URL, so they survive a refresh and can be shared.
  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false })
  }

  const filtered = (data?.products ?? []).filter(
    (p) =>
      (!slug || p.category_slug === slug) && (!query || matchesQuery(p, query)) && (!inStock || p.stock > 0),
  )
  const compare = sorts[sort]?.compare
  const products = compare ? [...filtered].sort(compare) : filtered

  const tab = (value: string, label: string) => (
    <Link
      key={value}
      href={value ? `/products?category=${value}` : "/products"}
      scroll={false}
      aria-current={slug === value ? "page" : undefined}
      className={cn(
        "shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-colors duration-300",
        slug === value ? "bg-ink text-chalk" : "bg-sand hover:bg-line",
      )}
    >
      {label}
    </Link>
  )

  return (
    <div className="wrap pb-24 pt-10 sm:pt-14">
      <header>
        <h1 key={slug} className="display overflow-hidden pb-[0.12em] text-[clamp(2.6rem,9vw,8rem)]">
          <span className="inline-block animate-line-up">{category?.name ?? "The collection"}</span>
        </h1>
        {category?.description && <p className="mt-3 max-w-xl text-muted">{category.description}</p>}
      </header>

      <nav aria-label="Categories" className="no-scrollbar mt-8 flex gap-2 overflow-x-auto">
        {tab("", "All")}
        {tabs.map((c) => tab(c.slug, c.name))}
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted" aria-live="polite">
            {data ? plural(products.length, "piece") : "Loading…"}
          </p>
          {query && (
            <button
              type="button"
              onClick={() => setParam("q", "")}
              className="flex items-center gap-2 rounded-full bg-sand px-3 py-1.5 text-[13px]"
            >
              “{query}” <X className="size-3.5" />
              <span className="sr-only">Clear search</span>
            </button>
          )}
        </div>
        <div className="flex items-center gap-5 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => setParam("stock", e.target.checked ? "1" : "")}
              className="size-4 accent-ink"
            />
            In stock
          </label>
          <label className="flex items-center gap-2">
            <span className="sr-only sm:not-sr-only sm:text-muted">Sort</span>
            <select
              value={sort}
              onChange={(e) => setParam("sort", e.target.value === "newest" ? "" : e.target.value)}
              className="bg-transparent font-medium"
            >
              {Object.entries(sorts).map(([value, { label }]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <ProductGridSkeleton />
      ) : products.length ? (
        <ProductGrid products={products} />
      ) : (
        <Message title="Nothing here yet" body="Try another category or clear your filters.">
          <Link href="/products" className={button()}>
            See all pieces
          </Link>
        </Message>
      )}
    </div>
  )
}
