"use client"

import { useState } from "react"
import { Loader } from "@/components/brand/logo"
import { LoadError } from "@/components/store/states"
import { Input } from "@/components/ui/field"
import { formatDZD } from "@/lib/format"
import { useWilayas } from "@/lib/store"

export function RateTable() {
  const { data, error, reload } = useWilayas()
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()
  const rows = (data ?? []).filter(
    (w) => !needle || w.name.toLowerCase().includes(needle) || w.name_ar.includes(needle) || String(w.code) === needle,
  )

  return (
    <section className="mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="display text-4xl sm:text-5xl">Price by wilaya</h2>
        <Input
          type="search"
          aria-label="Find a wilaya"
          placeholder="Find your wilaya"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="rounded-full sm:max-w-72"
        />
      </div>

      {error && !data ? (
        <LoadError message={error} retry={reload} />
      ) : !data ? (
        <Loader />
      ) : (
        <table className="mt-6 w-full text-[15px]">
          <thead className="border-b border-ink text-left text-[13px] text-muted">
            <tr>
              <th className="w-14 py-3">No.</th>
              <th className="py-3">Wilaya</th>
              <th className="py-3 text-right">Home</th>
              <th className="py-3 pl-4 text-right">Office pickup</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((w) => (
              <tr key={w.code} className="transition-colors hover:bg-paper">
                <td className="py-3 tabular-nums text-muted">{String(w.code).padStart(2, "0")}</td>
                <td className="py-3">
                  {w.name}
                  <span lang="ar" dir="rtl" className="ml-3 font-arabic text-muted">
                    {w.name_ar}
                  </span>
                </td>
                <td className="py-3 text-right tabular-nums">{formatDZD(w.price)}</td>
                <td className="py-3 pl-4 text-right tabular-nums">
                  {w.desk_price == null ? <span className="text-muted">Not available</span> : formatDZD(w.desk_price)}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-muted">
                  No wilaya matches “{query}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </section>
  )
}
