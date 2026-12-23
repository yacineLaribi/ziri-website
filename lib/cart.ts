"use client"

import { useSyncExternalStore } from "react"
import type { Product } from "./api"

export interface CartItem {
  id: string
  product_id: number
  slug: string
  name: string
  price: number
  quantity: number
  image: string
  selected_specs: Record<string, string>
  /** Stock at the time of adding; the server has the final say. */
  max?: number
}

const CART_KEY = "ziri_cart"
export const MAX_QUANTITY = 20
const EMPTY: CartItem[] = []

const listeners = new Set<() => void>()
let cachedRaw: string | null = null
let cachedItems: CartItem[] = EMPTY

function read(): CartItem[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(CART_KEY)
  } catch {
    return cachedItems
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw
    try {
      const parsed = raw ? JSON.parse(raw) : []
      cachedItems = Array.isArray(parsed) ? parsed : EMPTY
    } catch {
      cachedItems = EMPTY
    }
  }
  return cachedItems
}

function write(items: CartItem[]) {
  cachedItems = items
  cachedRaw = JSON.stringify(items)
  try {
    localStorage.setItem(CART_KEY, cachedRaw)
  } catch {
    // Private browsing: the bag still works for this visit.
  }
  listeners.forEach((notify) => notify())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener) // keep other tabs in sync
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

const clamp = (quantity: number, max = MAX_QUANTITY) => Math.max(1, Math.min(quantity, max, MAX_QUANTITY))

export function addToCart(item: Omit<CartItem, "id">) {
  const items = read()
  const key = JSON.stringify(item.selected_specs)
  const match = items.find((i) => i.product_id === item.product_id && JSON.stringify(i.selected_specs) === key)
  write(
    match
      ? items.map((i) =>
          i === match ? { ...i, ...item, id: i.id, quantity: clamp(i.quantity + item.quantity, item.max) } : i,
        )
      : [...items, { ...item, quantity: clamp(item.quantity, item.max), id: `${item.product_id}-${Date.now()}` }],
  )
}

export function setQuantity(id: string, quantity: number) {
  write(read().map((i) => (i.id === id ? { ...i, quantity: clamp(quantity, i.max) } : i)))
}

export function removeFromCart(id: string) {
  write(read().filter((i) => i.id !== id))
}

/**
 * Bring the bag up to date with the catalogue, so the total shown is the total
 * the courier collects. Reports the pieces that vanished or changed price.
 */
export function syncCart(products: Product[]) {
  const items = read()
  const removed: string[] = []
  const repriced: string[] = []
  const next = items.flatMap((item) => {
    const product = products.find((p) => p.id === item.product_id)
    if (!product) {
      removed.push(item.name)
      return []
    }
    if (product.price !== item.price) repriced.push(product.name)
    // Sold-out lines stay as they are: checkout names them so the customer can decide.
    const max = product.stock || item.max
    return [{ ...item, name: product.name, slug: product.slug, price: product.price, max, quantity: clamp(item.quantity, max) }]
  })
  if (JSON.stringify(next) !== JSON.stringify(items)) write(next)
  return { removed, repriced: [...new Set(repriced)] }
}

export function clearCart() {
  write([])
}

/** `ready` is false during server rendering, so pages don't flash an empty bag. */
export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY)
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  return {
    items,
    ready,
    count: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
  }
}
