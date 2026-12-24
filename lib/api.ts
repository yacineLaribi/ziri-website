export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"

export interface SpecField {
  name: string
  options: string[]
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string
  image: string
  specifications_schema: SpecField[]
  product_count: number
  created_at: string
}

export interface Product {
  id: number
  category_id: number
  category_name: string
  category_slug: string
  category_specs_schema: SpecField[]
  name: string
  slug: string
  description: string
  price: number
  original_price: number | null
  stock: number
  sold: number
  badge: string
  image: string
  images: string[]
  spec_images?: Record<string, string>
  specifications: Record<string, string[]>
  is_featured: boolean
  created_at: string
}

export interface OrderItem {
  id: number
  product_id: number | null
  product_name: string
  quantity: number
  price: number
  selected_specs: Record<string, string>
  image: string
}

export type OrderStatus = "pending" | "processing" | "shipped" | "completed" | "cancelled"

/** "desk" is pickup at the courier's office (stop desk). */
export type DeliveryType = "home" | "desk"

export interface Order {
  id: number
  order_number: string
  customer_name: string
  email: string
  phone: string
  address: string
  city: string
  wilaya: string
  note: string
  delivery_type: DeliveryType
  carrier: string
  shipping_fee: number
  total: number
  status: OrderStatus
  created_at: string
  items: OrderItem[]
}

/** The subset of an order returned to customers who track it. */
export type TrackedOrder = Pick<
  Order,
  "order_number" | "status" | "created_at" | "wilaya" | "city" | "delivery_type" | "shipping_fee" | "total" | "items"
>

export interface Wilaya {
  code: number
  name: string
  name_ar: string
  /** Home delivery. */
  price: number
  /** Office pickup, or null where there is no office. */
  desk_price: number | null
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  // Let the browser set the multipart boundary for file uploads.
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json")

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    throw new ApiError("We can't reach the store right now. Check your connection and try again.", 0)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.error || `Request failed (${res.status})`, res.status)
  return data as T
}

export function errorMessage(err: unknown, fallback = "Something went wrong") {
  return err instanceof Error ? err.message : fallback
}
