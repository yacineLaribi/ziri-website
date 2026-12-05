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
  id?: number
  product_id?: number
  product_name: string
  quantity: number
  price: number
  selected_specs: Record<string, string>
}

export interface Order {
  id: number
  order_number: string
  customer_name: string
  email: string
  phone: string
  address: string
  city: string
  wilaya: string
  total: number
  status: "pending" | "processing" | "shipped" | "completed" | "cancelled"
  created_at: string
  items: OrderItem[]
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data as T
}


export function formatDZD(amount: number): string {
  return `${Math.round(amount).toLocaleString("en-US")} DA`
}

export async function uploadProductImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append("file", file)
  const res = await fetch(`${API_BASE}/upload/`, {
    method: "POST",
    credentials: "include",
    body: formData,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || "Image upload failed")
  }
  return data.url as string
}
