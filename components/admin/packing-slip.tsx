"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Mark, Wordmark } from "@/components/brand/logo"
import type { Order } from "@/lib/api"
import { describeSpecs, formatDate, formatDZD } from "@/lib/format"

/** Hidden on screen. Printing while an order is open puts only this on paper. */
export function PackingSlip({ order }: { order: Order }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null

  return createPortal(
    <div className="print-slip p-8 text-sm text-black">
      <div className="flex items-start justify-between border-b-2 border-black pb-4">
        <div className="flex items-center gap-3">
          <Mark className="h-10" />
          <Wordmark className="text-2xl" />
        </div>
        <div className="text-right">
          <p className="text-lg font-bold">{order.order_number.replace("#", "")}</p>
          <p>{formatDate(order.created_at)}</p>
        </div>
      </div>
      <div className="mt-6">
        <p className="text-lg font-bold">{order.customer_name}</p>
        <p className="text-lg">{order.phone}</p>
        {order.address && <p>{order.address}</p>}
        <p>
          {order.city}, {order.wilaya}
        </p>
        <p className="mt-2 font-bold">
          {order.delivery_type === "desk" ? "OFFICE PICKUP (STOP DESK)" : "HOME DELIVERY"}
        </p>
        {order.note && <p className="mt-2 border border-black p-2">Note: {order.note}</p>}
      </div>
      <table className="mt-6 w-full text-left">
        <thead className="border-b border-black">
          <tr>
            <th className="py-2">Qty</th>
            <th>Piece</th>
            <th className="text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className="border-b border-black/20">
              <td className="py-2">{item.quantity}</td>
              <td>
                {item.product_name}
                <span className="block text-xs">{describeSpecs(item.selected_specs)}</span>
              </td>
              <td className="text-right">{formatDZD(item.price * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-right">Delivery: {formatDZD(order.shipping_fee)}</p>
      <p className="mt-1 text-right text-xl font-bold">To collect: {formatDZD(order.total)}</p>
      <p className="mt-10 text-center">Born under the Algerian moon</p>
    </div>,
    document.body,
  )
}
