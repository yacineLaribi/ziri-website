"use client"

import Link from "next/link"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { Mark } from "@/components/brand/logo"
import { button } from "@/components/ui/button"
import type { Order } from "@/lib/api"
import { describeDelivery, describeSpecs, formatDZD } from "@/lib/format"

export function Confirmation({ order }: { order: Order }) {
  const number = order.order_number.replace("#", "")

  return (
    <div className="mx-auto max-w-lg px-4 py-14 text-center animate-rise">
      <Mark className="mx-auto h-16 text-gold-deep" />
      <h1 className="display mt-7 text-4xl">Thank you, {order.customer_name.split(" ")[0]}</h1>
      <p className="mt-3 text-muted">Your order is in. Keep this number to follow it.</p>

      <button
        type="button"
        onClick={() =>
          navigator.clipboard?.writeText(number).then(
            () => toast("Order number copied"),
            () => {},
          )
        }
        className="mx-auto mt-6 flex items-center gap-3 border border-dashed border-ink/30 bg-paper px-6 py-3 font-display text-2xl"
      >
        {number}
        <Copy className="size-4 text-muted" />
        <span className="sr-only">Copy order number</span>
      </button>

      <div className="mt-8 bg-paper p-6 text-left text-sm">
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3 first:pt-0">
              <span>
                {item.quantity} × {item.product_name}
                <span className="block text-[13px] text-muted">{describeSpecs(item.selected_specs)}</span>
              </span>
              <span className="whitespace-nowrap tabular-nums">{formatDZD(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-line py-3 text-muted">
          <span>{describeDelivery(order.delivery_type, order.wilaya)}</span>
          <span className="tabular-nums">{formatDZD(order.shipping_fee)}</span>
        </div>
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <span className="flex items-center gap-2 font-medium">
            <Check className="size-4 text-emerald" /> {order.delivery_type === "desk" ? "To pay at pickup" : "To pay on delivery"}
          </span>
          <span className="font-display text-2xl tabular-nums">{formatDZD(order.total)}</span>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href={`/track?order=${number}`} className={button()}>
          Track this order
        </Link>
        <Link href="/products" className={button({ variant: "outline" })}>
          Keep shopping
        </Link>
      </div>
    </div>
  )
}
