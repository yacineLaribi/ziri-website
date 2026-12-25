"use client"

import Link from "next/link"
import { Star } from "@/components/brand/logo"
import { Tick } from "@/components/motion"
import { button } from "@/components/ui/button"
import { Drawer } from "@/components/ui/drawer"
import { CartItem, MAX_QUANTITY, removeFromCart, setQuantity, useCart } from "@/lib/cart"
import { describeSpecs, formatDZD } from "@/lib/format"
import { FALLBACK_IMAGE } from "@/lib/product"
import { openPanel, usePanel, useWilayaChoice } from "@/lib/store"
import { Quantity } from "./quantity"

export function BagLines({ items, onNavigate }: { items: CartItem[]; onNavigate?: () => void }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex animate-rise gap-4 py-5">
          <Link href={`/product/${item.slug}`} onClick={onNavigate} className="shrink-0">
            <img src={item.image || FALLBACK_IMAGE} alt={item.name} className="h-28 w-22 bg-sand object-cover" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex justify-between gap-3">
              <Link href={`/product/${item.slug}`} onClick={onNavigate} className="font-medium">
                {item.name}
              </Link>
              <span className="whitespace-nowrap text-sm tabular-nums">{formatDZD(item.price * item.quantity)}</span>
            </div>
            <p className="mt-1 text-[13px] text-muted">{describeSpecs(item.selected_specs)}</p>
            <div className="mt-auto flex items-center justify-between pt-3">
              <Quantity
                label={item.name}
                value={item.quantity}
                max={Math.min(item.max ?? MAX_QUANTITY, MAX_QUANTITY)}
                onChange={(q) => setQuantity(item.id, q)}
              />
              <button
                type="button"
                onClick={() => removeFromCart(item.id)}
                className="text-[13px] text-muted underline underline-offset-4 hover:text-star"
              >
                Remove
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Totals({ subtotal }: { subtotal: number }) {
  const { selected, delivery, fee } = useWilayaChoice()
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted">Subtotal</dt>
        <dd className="tabular-nums">{formatDZD(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted">{delivery === "desk" ? "Office pickup" : "Delivery"}
          {selected && `${delivery === "desk" ? " in" : " to"} ${selected.name}`}</dt>
        <dd className="tabular-nums"><Tick>{fee !== null ? formatDZD(fee) : "Set at checkout"}</Tick></dd>
      </div>
      <div className="flex items-baseline justify-between border-t border-line pt-3">
        <dt className="font-medium">{selected ? "Total" : "Total before delivery"}</dt>
        <dd className="font-display font-semibold tracking-tight text-2xl tabular-nums"><Tick>{formatDZD(subtotal + (fee ?? 0))}</Tick></dd>
      </div>
    </dl>
  )
}

export function BagDrawer() {
  const open = usePanel() === "bag"
  const { items, count, subtotal } = useCart()
  const close = () => openPanel(null)

  return (
    <Drawer open={open} onOpenChange={close} title={`Your bag (${count})`}>
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
          <Star className="size-6 text-star" />
          <p className="text-muted">Your bag is empty.</p>
          <Link href="/products" onClick={close} className={button()}>
            Shop the collection
          </Link>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-5">
            <BagLines items={items} onNavigate={close} />
          </div>
          <div className="space-y-4 border-t border-line bg-paper p-5">
            <Totals subtotal={subtotal} />
            <Link href="/checkout" onClick={close} className={button({ size: "lg", className: "w-full" })}>
              Checkout
            </Link>
            <p className="text-center text-[13px] text-muted">Pay in cash when your order arrives.</p>
            <Link href="/cart" onClick={close} className="block text-center text-[13px] underline underline-offset-4">
              View bag
            </Link>
          </div>
        </>
      )}
    </Drawer>
  )
}
