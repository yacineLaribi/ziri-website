"use client"

import { useEffect, useSyncExternalStore } from "react"
import { apiFetch, Category, errorMessage, Product, Wilaya } from "./api"

/** A value fetched once and shared by every component that asks for it. */
function createResource<T>(load: () => Promise<T>) {
  type State = { data?: T; error?: string; loading: boolean }
  const idle: State = { loading: true }
  let state = idle
  let started = false
  const listeners = new Set<() => void>()
  const set = (next: State) => {
    state = next
    listeners.forEach((notify) => notify())
  }
  const reload = () => {
    started = true
    set({ data: state.data, loading: true })
    return load().then(
      (data) => set({ data, loading: false }),
      (err) => set({ data: state.data, error: errorMessage(err), loading: false }),
    )
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }
  return function useResource() {
    const snapshot = useSyncExternalStore(
      subscribe,
      () => state,
      () => idle,
    )
    // Refresh on each new mount so stock and prices don't go stale during a visit.
    useEffect(() => {
      if (!started || !state.loading) reload()
    }, [])
    return { ...snapshot, reload }
  }
}

export const useCatalog = createResource(async () => {
  const [c, p] = await Promise.all([
    apiFetch<{ categories: Category[] }>("/categories/"),
    apiFetch<{ products: Product[] }>("/products/"),
  ])
  return { categories: c.categories, products: p.products }
})

export const useWilayas = createResource(async () => {
  const res = await apiFetch<{ wilayas: Wilaya[] }>("/shipping-rates/")
  return res.wilayas
})

// The chosen wilaya follows the customer from product page to checkout.
const WILAYA_KEY = "ziri_wilaya"
const wilayaListeners = new Set<() => void>()

export function setWilayaCode(code: string) {
  try {
    localStorage.setItem(WILAYA_KEY, code)
  } catch {
    // ignore: the choice just won't be remembered
  }
  wilayaListeners.forEach((notify) => notify())
}

export function useWilayaChoice() {
  const code = useSyncExternalStore(
    (listener) => {
      wilayaListeners.add(listener)
      return () => void wilayaListeners.delete(listener)
    },
    () => {
      try {
        return localStorage.getItem(WILAYA_KEY) || ""
      } catch {
        return ""
      }
    },
    () => "",
  )
  const wilayas = useWilayas()
  const selected = wilayas.data?.find((w) => String(w.code) === code)
  return { code: selected ? code : "", selected, wilayas: wilayas.data ?? [], loading: wilayas.loading }
}

// Bag drawer and search overlay visibility.
type Panel = "bag" | "search" | "menu" | null
let panel: Panel = null
const panelListeners = new Set<() => void>()

export function openPanel(next: Panel) {
  panel = next
  panelListeners.forEach((notify) => notify())
}

export function usePanel() {
  return useSyncExternalStore(
    (listener) => {
      panelListeners.add(listener)
      return () => void panelListeners.delete(listener)
    },
    () => panel,
    () => null,
  )
}
