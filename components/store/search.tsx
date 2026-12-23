"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Search } from "lucide-react"
import { Drawer } from "@/components/ui/drawer"
import { Input } from "@/components/ui/field"
import { formatDZD, plural } from "@/lib/format"
import { gallery } from "@/lib/product"
import { openPanel, useCatalog, usePanel } from "@/lib/store"
import { matchesQuery } from "@/lib/search"

export function SearchPanel() {
  const router = useRouter()
  const open = usePanel() === "search"
  return (
    <Drawer open={open} onOpenChange={() => openPanel(null)} title="Search" side="top">
      {/* Mounted only while open, so each search starts empty. */}
      <SearchBody
        submit={(query) => {
          openPanel(null)
          router.push(`/products?q=${encodeURIComponent(query)}`)
        }}
      />
    </Drawer>
  )
}

function SearchBody({ submit }: { submit: (query: string) => void }) {
  const [query, setQuery] = useState("")
  const { data, loading, error } = useCatalog()
  const results = query.trim() ? (data?.products.filter((p) => matchesQuery(p, query)) ?? []) : []
  const close = () => openPanel(null)

  return (
    <div className="wrap max-w-3xl overflow-y-auto py-6">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          if (query.trim()) submit(query.trim())
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input
          autoFocus
          type="search"
          aria-label="Search the collection"
          placeholder="Search by name, category or colour"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-11"
        />
      </form>

      {!query.trim() ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {data?.categories
            .filter((c) => c.product_count > 0)
            .map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                onClick={close}
                className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink"
              >
                {c.name}
              </Link>
            ))}
        </div>
      ) : (
        <div className="mt-6" aria-live="polite">
          <p className="text-sm text-muted">
            {error
              ? error
              : loading && !data
                ? "Searching…"
                : results.length
                  ? plural(results.length, "piece")
                  : `Nothing matches “${query.trim()}”.`}
          </p>
          <ul className="mt-2 divide-y divide-line">
            {results.slice(0, 5).map((product) => (
              <li key={product.id}>
                <Link href={`/product/${product.slug}`} onClick={close} className="flex items-center gap-4 py-3">
                  <img src={gallery(product)[0]} alt="" className="h-16 w-13 bg-sand object-cover" />
                  <span className="flex-1">
                    <span className="block font-medium">{product.name}</span>
                    <span className="text-[13px] text-muted">{product.category_name}</span>
                  </span>
                  <span className="text-sm tabular-nums">{formatDZD(product.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
