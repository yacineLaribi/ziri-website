"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { Download } from "lucide-react"
import { useAdmin } from "@/components/admin/data"
import { OrderPanel } from "@/components/admin/order-panel"
import { Empty, PageHeader, SearchInput, StatusBadge, Thumb } from "@/components/admin/ui"
import { button } from "@/components/ui/button"
import type { Order } from "@/lib/api"
import { downloadCsv } from "@/lib/csv"
import { describeSpecs, formatDate, formatDZD, ORDER_STATUS, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

function exportOrders(orders: Order[]) {
  downloadCsv(`ziri-orders-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Order", "Date", "Status", "Name", "Phone", "Wilaya", "Commune", "Delivery type", "Couriers", "Address", "Note", "Items", "Delivery", "Total"],
    ...orders.map((o) => [
      o.order_number.replace("#", ""),
      formatDate(o.created_at, true),
      ORDER_STATUS[o.status].label,
      o.customer_name,
      o.phone,
      o.wilaya,
      o.city,
      o.delivery_type === "desk" ? "Office pickup" : "Home",
      o.carrier,
      o.address,
      o.note,
      o.items.map((i) => `${i.quantity}x ${i.product_name} (${describeSpecs(i.selected_specs)})`).join("; "),
      o.shipping_fee,
      o.total,
    ]),
  ])
}

export default function OrdersPage() {
  const { orders } = useAdmin()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const status = params.get("status") ?? ""
  const openId = Number(params.get("order"))
  const [query, setQuery] = useState("")

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false })
  }

  const needle = query.trim().toLowerCase()
  const shown = orders.filter(
    (o) =>
      (!status || o.status === status) &&
      (!needle ||
        [o.order_number, o.customer_name, o.phone, o.wilaya, o.city].join(" ").toLowerCase().includes(needle)),
  )
  const tabs = [["", "All"], ...Object.entries(ORDER_STATUS).map(([key, { label }]) => [key, label])]
  const count = (key: string) => orders.filter((o) => !key || o.status === key).length
  const open = (order: Order) => setParam("order", String(order.id))

  return (
    <>
      <PageHeader title="Orders" description="New orders appear here within a minute.">
        <button
          type="button"
          disabled={!shown.length}
          onClick={() => exportOrders(shown)}
          className={button({ variant: "outline", size: "sm" })}
        >
          <Download className="size-4" /> Export CSV
        </button>
      </PageHeader>

      <div className="no-scrollbar mb-4 flex gap-1 overflow-x-auto" role="group" aria-label="Filter by status">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={status === key}
            onClick={() => setParam("status", key)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-sm",
              status === key ? "bg-ink text-chalk" : "text-muted hover:bg-sand",
            )}
          >
            {label} <span className="tabular-nums opacity-70">{count(key)}</span>
          </button>
        ))}
      </div>

      <SearchInput
        aria-label="Search orders"
        placeholder="Search name, phone, number or wilaya"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="mb-4 sm:max-w-sm"
      />

      <div className="overflow-hidden rounded-lg border border-line bg-paper">
        {shown.length === 0 ? (
          <Empty>{orders.length ? "No orders match." : "No orders yet. They will land here."}</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="hidden border-b border-line text-left text-xs text-muted md:table-header-group">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Pieces</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => open(o)}
                  className="flex cursor-pointer flex-wrap items-center gap-x-3 px-4 py-3 hover:bg-chalk md:table-row md:p-0"
                >
                  <td className="md:px-4 md:py-3">
                    <button type="button" className="font-semibold hover:underline">
                      {o.order_number.replace("#", "")}
                    </button>
                    <span className="block text-xs text-muted">{formatDate(o.created_at)}</span>
                  </td>
                  <td className="order-3 w-full pt-2 md:w-auto md:px-4 md:py-3">
                    <span className="block font-medium">{o.customer_name}</span>
                    <span className="text-xs text-muted">
                      {o.phone} · {o.wilaya}
                      {o.delivery_type === "desk" && " · Pickup"}
                    </span>
                  </td>
                  <td className="hidden md:table-cell md:px-4 md:py-3">
                    <span className="flex items-center gap-2">
                      <Thumb src={o.items[0]?.image} />
                      <span className="text-xs text-muted">
                        {plural(
                          o.items.reduce((n, i) => n + i.quantity, 0),
                          "piece",
                        )}
                      </span>
                    </span>
                  </td>
                  <td className="ml-auto md:ml-0 md:px-4 md:py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="order-4 w-full text-right font-semibold tabular-nums md:w-auto md:px-4 md:py-3">
                    {formatDZD(o.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <OrderPanel order={orders.find((o) => o.id === openId)} onClose={() => setParam("order", "")} />
    </>
  )
}
