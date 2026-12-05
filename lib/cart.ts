export interface CartItem {
  id: string
  product_id: number
  slug: string
  name: string
  price: number
  quantity: number
  image: string
  selected_specs: Record<string, string>
}

const CART_KEY = "ziri_cart"

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(CART_KEY)
    return raw ? (JSON.parse(raw) as CartItem[]) : []
  } catch {
    return []
  }
}

export function saveCart(items: CartItem[]): void {
  if (typeof window === "undefined") return
  localStorage.setItem(CART_KEY, JSON.stringify(items))
}

export function addToCart(item: Omit<CartItem, "id">): CartItem[] {
  const items = getCart()
  const specKey = JSON.stringify(item.selected_specs || {})
  const existing = items.find(
    (i) => i.product_id === item.product_id && JSON.stringify(i.selected_specs || {}) === specKey,
  )
  if (existing) {
    existing.quantity += item.quantity
  } else {
    items.push({ ...item, id: `${item.product_id}-${Date.now()}` })
  }
  saveCart(items)
  return items
}

export function updateCartQuantity(id: string, delta: number): CartItem[] {
  const items = getCart().map((i) =>
    i.id === id ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i,
  )
  saveCart(items)
  return items
}

export function removeFromCart(id: string): CartItem[] {
  const items = getCart().filter((i) => i.id !== id)
  saveCart(items)
  return items
}

export function clearCart(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(CART_KEY)
}

