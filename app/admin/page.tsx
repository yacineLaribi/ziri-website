"use client"

import Link from "next/link"
import { ArrowRight, Plus } from "lucide-react"
import { useAdmin } from "@/components/admin/data"
import { SalesChart } from "@/components/admin/sales-chart"
import { Card, Empty, PageHeader, StatusBadge, Thumb } from "@/components/admin/ui"
import { button } from "@/components/ui/button"
import { formatDate, formatDZD, ORDER_STATUS, plural } from "@/lib/format"

function Stat({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <Card>
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-2 font-display font-semibold tracking-tight text-3xl tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </Card>
  )
}

const more = "flex items-center gap-1 text-xs text-muted hover:text-ink"

export default function OverviewPage() {
  const { stats, orders, categories } = useAdmin()
  // Oldest first: whoever has waited longest is served first.
  const open = orders.filter((o) => o.status === "pending" || o.status === "processing").reverse()

  return (
    <>
      <PageHeader title="Overview" description="What happened, and what needs you next.">
        <Link href="/admin/products/new" className={button({ size: "sm" })}>
          <Plus className="size-4" /> New product
        </Link>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Cash collected" value={formatDZD(stats.collected)} note="Delivered orders, fees included" />
        <Stat label="On the way" value={formatDZD(stats.in_progress)} note="Open orders, not yet paid" />
        <Stat label="Orders" value={stats.total_orders} note={`${plural(stats.total_units_sold, "unit")} sold`} />
        <Stat
          label="Catalogue"
          value={stats.total_products}
          note={`${plural(stats.total_products, "product")} in ${plural(categories.length, "category", "categories")}`}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[3fr_2fr]">
        <SalesChart daily={stats.daily} />
        <Card
          title={`To prepare (${open.length})`}
          action={
            <Link href="/admin/orders" className={more}>
              All orders <ArrowRight className="size-3" />
            </Link>
          }
        >
          {open.length === 0 ? (
            <Empty>Nothing waiting. Every order has left the atelier.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {open.slice(0, 6).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders?order=${o.id}`} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{o.customer_name}</span>
                      <span className="text-xs text-muted">
                        {o.order_number.replace("#", "")} · {formatDate(o.created_at)}
                      </span>
                    </span>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card title="Orders by status">
          <ul className="space-y-3">
            {stats.orders_by_status.map((s) => (
              <li key={s.status}>
                <Link href={`/admin/orders?status=${s.status}`} className="block">
                  <span className="flex justify-between text-sm">
                    {ORDER_STATUS[s.status].label}
                    <span className="tabular-nums text-muted">{s.count}</span>
                  </span>
                  <span className="mt-1 block h-1.5 rounded-full bg-sand">
                    <span
                      className="block h-full rounded-full bg-gold-deep"
                      style={{ width: `${stats.total_orders ? (s.count / stats.total_orders) * 100 : 0}%` }}
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={`Low stock (${stats.low_stock_threshold} or fewer)`}>
          {stats.low_stock.length === 0 ? (
            <Empty>Stock is healthy.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {stats.low_stock.slice(0, 5).map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 py-2">
                    <Thumb src={p.image} />
                    <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                    <span className="text-sm font-semibold text-star">{p.stock ? `${p.stock} left` : "Sold out"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Best sellers">
          {stats.top_products.length === 0 ? (
            <Empty>Your best sellers appear after the first sale.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {stats.top_products.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 py-2">
                    <Thumb src={p.image} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{p.name}</span>
                      <span className="text-xs text-muted">{p.category_name}</span>
                    </span>
                    <span className="text-sm tabular-nums">{p.sold} sold</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
