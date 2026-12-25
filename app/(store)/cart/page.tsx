"use client"

import Link from "next/link"
import { Loader } from "@/components/brand/logo"
import { BagLines, Totals } from "@/components/store/bag"
import { DeliveryPicker } from "@/components/store/delivery-picker"
import { Message } from "@/components/store/states"
import { button } from "@/components/ui/button"
import { useCart } from "@/lib/cart"
import { plural } from "@/lib/format"

export default function CartPage() {
  const { items, ready, count, subtotal } = useCart()

  if (!ready) return <Loader />
  if (!items.length) {
    return (
      <Message title="Your bag is empty" body="Pieces you add will wait for you here.">
        <Link href="/products" className={button()}>
          Shop the collection
        </Link>
      </Message>
    )
  }

  return (
    <div className="wrap pb-24 pt-10 sm:pt-14">
      <h1 className="display text-5xl sm:text-7xl">Your bag</h1>
      <p className="mt-2 text-muted">{plural(count, "piece")}</p>

      <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <div className="border-y border-line">
          <BagLines items={items} />
        </div>
        <aside className="space-y-5 rounded-2xl bg-paper p-6 lg:sticky lg:top-28">
          <DeliveryPicker id="bag-wilaya" />
          <Totals subtotal={subtotal} />
          <Link href="/checkout" className={button({ size: "lg", className: "w-full" })}>
            Checkout
          </Link>
          <p className="text-center text-[13px] text-muted">Cash on delivery. No card needed.</p>
        </aside>
      </div>
    </div>
  )
}
