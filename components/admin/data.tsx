"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { Loader } from "@/components/brand/logo"
import { LoadError } from "@/components/store/states"
import { adminFetch } from "@/lib/admin"
import { apiFetch, Category, errorMessage, Order, OrderStatus, Product } from "@/lib/api"
import { plural } from "@/lib/format"

export interface ProductBrief {
  id: number
  name: string
  category_name: string
  image: string
  price: number
  sold: number
  stock: number
}

export interface Stats {
  collected: number
  in_progress: number
  total_orders: number
  total_units_sold: number
  total_products: number
  total_categories: number
  low_stock: ProductBrief[]
  low_stock_threshold: number
  top_products: ProductBrief[]
  orders_by_status: { status: OrderStatus; count: number; value: number }[]
  daily: { date: string; orders: number; sales: number }[]
}

interface Data {
  stats: Stats
  orders: Order[]
  products: Product[]
  categories: Category[]
  refresh: () => Promise<void>
}

const Context = createContext<Data | null>(null)

export function useAdmin() {
  const data = useContext(Context)
  if (!data) throw new Error("useAdmin must be used inside AdminDataProvider")
  return data
}

const REFRESH_MS = 60_000

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Omit<Data, "refresh"> | null>(null)
  const [error, setError] = useState("")
  const seenOrders = useRef<Set<number> | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [stats, orders, products, categories] = await Promise.all([
        adminFetch<Stats>("/dashboard/stats/"),
        adminFetch<{ orders: Order[] }>("/orders/"),
        apiFetch<{ products: Product[] }>("/products/"),
        apiFetch<{ categories: Category[] }>("/categories/"),
      ])
      const arrived = orders.orders.filter((o) => seenOrders.current && !seenOrders.current.has(o.id))
      if (arrived.length) toast.success(`${plural(arrived.length, "new order")} received`)
      seenOrders.current = new Set(orders.orders.map((o) => o.id))
      setData({ stats, orders: orders.orders, products: products.products, categories: categories.categories })
      setError("")
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [])

  // Keep an open dashboard current so new orders are noticed.
  useEffect(() => {
    refresh()
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh()
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [refresh])

  if (!data) return error ? <LoadError message={error} retry={refresh} /> : <Loader label="Opening the atelier" />

  return <Context.Provider value={{ ...data, refresh }}>{children}</Context.Provider>
}
