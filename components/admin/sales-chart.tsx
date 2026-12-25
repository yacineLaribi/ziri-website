"use client"

import { useState } from "react"
import { formatDZD, plural } from "@/lib/format"
import type { Stats } from "./data"
import { Card } from "./ui"

const day = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso))

/** Round the axis up to 1, 2 or 5 times a power of ten. */
function ceiling(value: number) {
  if (value <= 0) return 1000
  const power = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 5, 10].map((m) => m * power).find((n) => n >= value)!
}

const compact = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n)

export function SalesChart({ daily }: { daily: Stats["daily"] }) {
  const [active, setActive] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const max = ceiling(Math.max(...daily.map((d) => d.sales)))
  const total = daily.reduce((sum, d) => sum + d.sales, 0)
  const orders = daily.reduce((sum, d) => sum + d.orders, 0)
  const shown = active === null ? null : daily[active]

  return (
    <Card
      title="Sales, last 30 days"
      action={
        <button type="button" onClick={() => setTable(!table)} className="text-xs text-muted underline underline-offset-4">
          {table ? "Show chart" : "Show table"}
        </button>
      }
    >
      <p className="font-display font-semibold tracking-tight text-3xl tabular-nums">{formatDZD(shown ? shown.sales : total)}</p>
      <p className="mb-5 text-[13px] text-muted">
        {shown ? `${day(shown.date)} · ${plural(shown.orders, "order")}` : `${plural(orders, "order")}, delivery fees not included`}
      </p>

      {table ? (
        <div className="max-h-56 overflow-y-auto">
          <table className="w-full text-sm tabular-nums">
            <thead className="sticky top-0 bg-paper text-left text-xs text-muted">
              <tr>
                <th className="py-2 font-medium">Day</th>
                <th className="py-2 text-right font-medium">Orders</th>
                <th className="py-2 text-right font-medium">Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...daily].reverse().map((d) => (
                <tr key={d.date}>
                  <td className="py-1.5">{day(d.date)}</td>
                  <td className="py-1.5 text-right">{d.orders}</td>
                  <td className="py-1.5 text-right">{formatDZD(d.sales)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <figure>
          <div className="flex gap-3">
            <div className="flex h-44 flex-col justify-between text-right text-[11px] leading-none text-muted tabular-nums">
              <span>{compact(max)}</span>
              <span>{compact(max / 2)}</span>
              <span>0</span>
            </div>
            <div className="relative h-44 flex-1">
              <div className="absolute inset-x-0 top-0 border-t border-line" />
              <div className="absolute inset-x-0 top-1/2 border-t border-line" />
              <div className="relative flex h-full items-end gap-0.5 border-b border-ink/25" onMouseLeave={() => setActive(null)}>
                {daily.map((d, i) => (
                  // The whole column is the hover target, not just the bar.
                  <button
                    key={d.date}
                    type="button"
                    aria-label={`${day(d.date)}: ${formatDZD(d.sales)}, ${plural(d.orders, "order")}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="flex h-full flex-1 items-end justify-center"
                  >
                    <span
                      className={`w-full max-w-4 rounded-t-[4px] ${active === i ? "bg-ink" : "bg-gold-deep"}`}
                      style={{ height: d.sales ? `max(3px, ${(d.sales / max) * 100}%)` : 0 }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <figcaption className="mt-2 flex justify-between pl-9 text-[11px] text-muted">
            <span>{day(daily[0].date)}</span>
            <span>{day(daily[Math.floor(daily.length / 2)].date)}</span>
            <span>Today</span>
          </figcaption>
        </figure>
      )}
    </Card>
  )
}
