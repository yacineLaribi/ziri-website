"use client"

import { useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Star } from "@/components/brand/logo"
import { button } from "@/components/ui/button"
import { Field, Input } from "@/components/ui/field"
import { apiFetch, errorMessage, TrackedOrder } from "@/lib/api"
import { describeDelivery, describeSpecs, formatDate, formatDZD, ORDER_FLOW, ORDER_STATUS } from "@/lib/format"
import { TRACK_PHONE_KEY } from "@/lib/phone"
import { FALLBACK_IMAGE } from "@/lib/product"
import { cn } from "@/lib/utils"

export function Tracker() {
  const params = useSearchParams()
  const [number, setNumber] = useState(params.get("order") ?? "")
  const [phone, setPhone] = useState("")
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const lookUp = async (orderNumber: string, orderPhone: string) => {
    setLoading(true)
    setError("")
    try {
      const res = await apiFetch<{ order: TrackedOrder }>("/orders/track/", {
        method: "POST",
        body: JSON.stringify({ order_number: orderNumber, phone: orderPhone }),
      })
      setOrder(res.order)
    } catch (err) {
      setOrder(null)
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  // Straight from checkout we already know both, so show the status at once.
  useEffect(() => {
    let saved = ""
    try {
      saved = sessionStorage.getItem(TRACK_PHONE_KEY) ?? ""
    } catch {
      return
    }
    setPhone(saved)
    const initial = params.get("order")
    if (initial && saved) lookUp(initial, saved)
    // Runs once on arrival; later edits are submitted by hand.
  }, [])

  return (
    <div className="mx-auto max-w-xl px-4 pb-24 pt-12 sm:pt-16">
      <h1 className="display text-center text-5xl sm:text-6xl">Track your order</h1>
      <p className="mt-3 text-center text-muted">Use the number from your confirmation and the phone you gave us.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          lookUp(number, phone)
        }}
        className="mt-10 grid gap-4 sm:grid-cols-2"
      >
        <Field label="Order number" htmlFor="order">
          <Input
            id="order"
            required
            placeholder="ZIRI-00012"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
          />
        </Field>
        <Field label="Phone" htmlFor="track-phone">
          <Input
            id="track-phone"
            required
            type="tel"
            autoComplete="tel"
            placeholder="0555 12 34 56"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </Field>
        <button type="submit" disabled={loading} className={button({ size: "lg", className: "sm:col-span-2" })}>
          {loading ? "Looking…" : "Track order"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-5 text-center text-sm text-star">
          {error}
        </p>
      )}
      {order && <Result order={order} />}
    </div>
  )
}

function Result({ order }: { order: TrackedOrder }) {
  const reached = ORDER_FLOW.indexOf(order.status)

  return (
    <section aria-live="polite" className="mt-12 rounded-2xl bg-paper p-6 animate-rise sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-5">
        <h2 className="font-display font-semibold tracking-tight text-2xl">{order.order_number.replace("#", "")}</h2>
        <p className="text-sm text-muted">Placed {formatDate(order.created_at)}</p>
      </div>

      {order.status === "cancelled" ? (
        <p className="my-6 border-l-2 border-star pl-4">
          <strong>This order was cancelled.</strong>
          <span className="block text-sm text-muted">If that's a surprise, send us a message on Instagram.</span>
        </p>
      ) : (
        <ol className="my-6">
          {ORDER_FLOW.map((status, i) => {
            const done = i <= reached
            return (
              <li key={status} aria-current={i === reached ? "step" : undefined} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      "grid size-7 animate-pop place-items-center rounded-full border",
                      done ? "border-ink bg-ink text-gold" : "border-line text-line",
                    )}
                    style={{ animationDelay: `${i * 140}ms` }}
                  >
                    <Star className="size-2.5" />
                  </span>
                  {i < ORDER_FLOW.length - 1 && <span className={cn("h-7 w-px", i < reached ? "bg-ink" : "bg-line")} />}
                </div>
                <span className={cn("pt-1 text-[15px]", i === reached ? "font-semibold" : !done && "text-muted")}>
                  {ORDER_STATUS[status].customer}
                </span>
              </li>
            )
          })}
        </ol>
      )}

      <ul className="divide-y divide-line border-y border-line">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-4 py-4 text-sm">
            <img src={item.image || FALLBACK_IMAGE} alt="" className="h-18 w-14 bg-sand object-cover" />
            <div className="flex-1">
              <p className="font-medium">{item.product_name}</p>
              <p className="text-[13px] text-muted">{describeSpecs(item.selected_specs)}</p>
              <p className="text-[13px] text-muted">Qty {item.quantity}</p>
            </div>
            <span className="tabular-nums">{formatDZD(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between text-muted">
          <dt>{describeDelivery(order.delivery_type, `${order.city}, ${order.wilaya}`)}</dt>
          <dd className="tabular-nums">{formatDZD(order.shipping_fee)}</dd>
        </div>
        <div className="flex items-baseline justify-between">
          <dt className="font-medium">Total, paid in cash</dt>
          <dd className="font-display font-semibold tracking-tight text-2xl tabular-nums">{formatDZD(order.total)}</dd>
        </div>
      </dl>
    </section>
  )
}
