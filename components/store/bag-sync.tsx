"use client"

import { useEffect } from "react"
import { toast } from "sonner"
import { syncCart } from "@/lib/cart"
import { useCatalog } from "@/lib/store"

/** Keeps the bag's prices and stock current wherever a customer can see them. */
export function BagSync() {
  const { data } = useCatalog()

  useEffect(() => {
    if (!data) return
    const { removed, repriced } = syncCart(data.products)
    removed.forEach((name) => toast(`${name} is no longer available, so we took it out of your bag`))
    repriced.forEach((name) => toast(`The price of ${name} has changed. Your bag is up to date.`))
  }, [data])

  return null
}
