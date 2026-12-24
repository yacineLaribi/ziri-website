"use client"

import { useState } from "react"
import Link from "next/link"
import { Copy, MessageCircle, Phone, Printer } from "lucide-react"
import { toast } from "sonner"
import { button } from "@/components/ui/button"
import { Confirm } from "@/components/ui/confirm"
import { Drawer } from "@/components/ui/drawer"
import { Select } from "@/components/ui/field"
import { adminFetch } from "@/lib/admin"
import { errorMessage, Order, OrderStatus } from "@/lib/api"
import { describeSpecs, formatDate, formatDZD, ORDER_FLOW, ORDER_STATUS, whatsappUrl } from "@/lib/format"
import { useAdmin } from "./data"
import { PackingSlip } from "./packing-slip"
import { StatusBadge, Thumb } from "./ui"

export function OrderPanel({ order, onClose }: { order?: Order; onClose: () => void }) {
  return (
    <Drawer
      open={Boolean(order)}
      onOpenChange={onClose}
      title={order ? `Order ${order.order_number.replace("#", "")}` : ""}
      className="max-w-lg"
    >
      {order && <Body order={order} onClose={onClose} />}
    </Drawer>
  )
}

function Body({ order, onClose }: { order: Order; onClose: () => void }) {
  const { refresh } = useAdmin()
  const [busy, setBusy] = useState(false)
  const next = ORDER_FLOW[ORDER_FLOW.indexOf(order.status) + 1]
  const canAdvance = order.status !== "cancelled" && next
  const subtotal = order.total - order.shipping_fee

  const run = async (task: () => Promise<unknown>, done: string) => {
    setBusy(true)
    try {
      await task()
      await refresh()
      toast.success(done)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const setStatus = (status: OrderStatus) =>
    run(
      () => adminFetch(`/orders/${order.id}/`, { method: "PATCH", body: JSON.stringify({ status }) }),
      `${order.order_number.replace("#", "")} is now ${ORDER_STATUS[status].label.toLowerCase()}`,
    )

  const copyAddress = () =>
    navigator.clipboard
      ?.writeText([order.customer_name, order.phone, order.address, `${order.city}, ${order.wilaya}`].filter(Boolean).join("\n"))
      .then(
        () => toast("Address copied"),
        () => toast.error("Couldn't copy"),
      )

  const quiet = button({ variant: "outline", size: "sm" })

  return (
    <>
      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        <div className="flex items-center justify-between">
          <StatusBadge status={order.status} />
          <span className="text-[13px] text-muted">{formatDate(order.created_at, true)}</span>
        </div>

        <section>
          <h3 className="text-lg font-semibold">{order.customer_name}</h3>
          <p className="text-sm tabular-nums">{order.phone}</p>
          {order.email && <p className="text-sm text-muted">{order.email}</p>}
          <p className="mt-2 text-sm">
            {order.address && (
              <>
                {order.address}
                <br />
              </>
            )}
            {order.city}, {order.wilaya}
          </p>
          <p className="mt-2 text-sm font-semibold">
            {order.delivery_type === "desk" ? "Office pickup (stop desk)" : "Home delivery"}
          </p>
          {order.carrier && <p className="text-[13px] text-muted">Office price from {order.carrier}</p>}
          {order.note && <p className="mt-3 border-l-2 border-gold bg-paper p-3 text-sm">“{order.note}”</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`tel:${order.phone}`} className={quiet}>
              <Phone className="size-3.5" /> Call
            </a>
            <a href={whatsappUrl(order.phone)} target="_blank" rel="noreferrer" className={quiet}>
              <MessageCircle className="size-3.5" /> WhatsApp
            </a>
            <button type="button" onClick={copyAddress} className={quiet}>
              <Copy className="size-3.5" /> Copy
            </button>
            <button type="button" onClick={() => window.print()} className={quiet}>
              <Printer className="size-3.5" /> Packing slip
            </button>
          </div>
        </section>

        <section className="border-y border-line">
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.id} className="flex gap-3 py-3">
                <Thumb src={item.image} className="h-16 w-13" />
                <div className="min-w-0 flex-1 text-sm">
                  {item.product_id ? (
                    <Link href={`/admin/products/${item.product_id}`} className="font-medium hover:underline">
                      {item.product_name}
                    </Link>
                  ) : (
                    <span className="font-medium">{item.product_name}</span>
                  )}
                  <p className="text-[13px] text-muted">{describeSpecs(item.selected_specs)}</p>
                  <p className="text-[13px] text-muted">
                    {item.quantity} × {formatDZD(item.price)}
                  </p>
                </div>
                <span className="text-sm tabular-nums">{formatDZD(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
        </section>

        <dl className="space-y-1.5 text-sm tabular-nums">
          <div className="flex justify-between text-muted">
            <dt>Subtotal</dt>
            <dd>{formatDZD(subtotal)}</dd>
          </div>
          <div className="flex justify-between text-muted">
            <dt>Delivery</dt>
            <dd>{formatDZD(order.shipping_fee)}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>To collect</dt>
            <dd>{formatDZD(order.total)}</dd>
          </div>
        </dl>

        <label className="flex items-center justify-between gap-3 text-[13px] text-muted">
          Correct the status
          <Select
            value={order.status}
            disabled={busy}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
            className="h-9 w-40 text-sm"
          >
            {Object.entries(ORDER_STATUS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>

        <Confirm
          trigger={
            <button type="button" disabled={busy} className="text-[13px] text-star underline underline-offset-4">
              Delete order
            </button>
          }
          title="Delete this order?"
          description="It disappears from your records and totals. If it hasn't shipped, its stock is returned. To keep the history, cancel it instead."
          action="Delete"
          onConfirm={async () => {
            await run(() => adminFetch(`/orders/${order.id}/`, { method: "DELETE" }), "Order deleted")
            onClose()
          }}
        />
      </div>

      <div className="flex gap-2 border-t border-line bg-paper p-4">
        {order.status !== "cancelled" && order.status !== "completed" && (
          <Confirm
            trigger={
              <button type="button" disabled={busy} className={button({ variant: "outline" })}>
                Cancel order
              </button>
            }
            title="Cancel this order?"
            description="The pieces go back into stock and the customer sees it as cancelled."
            action="Cancel order"
            onConfirm={() => setStatus("cancelled")}
          />
        )}
        {canAdvance ? (
          <button type="button" disabled={busy} onClick={() => setStatus(next)} className={button({ className: "flex-1" })}>
            Mark as {ORDER_STATUS[next].label.toLowerCase()}
          </button>
        ) : order.status === "cancelled" ? (
          <button type="button" disabled={busy} onClick={() => setStatus("pending")} className={button({ className: "flex-1" })}>
            Reopen order
          </button>
        ) : (
          <p className="flex-1 text-center text-sm font-semibold text-emerald">Delivered and collected</p>
        )}
      </div>

      <PackingSlip order={order} />
    </>
  )
}
