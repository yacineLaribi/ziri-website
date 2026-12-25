"use client"

import { useEffect, useSyncExternalStore } from "react"
import { apiFetch, Category, DeliveryType, errorMessage, Product, Wilaya } from "./api"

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
  // Skip the browser cache: a stale price here differs from what the server charges.
  const res = await apiFetch<{ wilayas: Wilaya[] }>("/shipping-rates/", { cache: "no-cache" })
  return res.wilayas
})

/** A string kept in localStorage and shared by every component that reads it. */
function createChoice(key: string) {
  const listeners = new Set<() => void>()
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }
  const read = () => {
    try {
      return localStorage.getItem(key) || ""
    } catch {
      return ""
    }
  }
  const set = (value: string) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // ignore: the choice just won't be remembered
    }
    listeners.forEach((notify) => notify())
  }
  return [() => useSyncExternalStore(subscribe, read, () => ""), set] as const
}

// The chosen wilaya and delivery type follow the customer from product page to checkout.
const [useWilayaCode, setWilayaCode] = createChoice("ziri_wilaya")
const [useDeliveryType, setDelivery] = createChoice("ziri_delivery")

export { setWilayaCode }
export const setDeliveryType = (type: DeliveryType) => setDelivery(type)

export function useWilayaChoice() {
  const code = useWilayaCode()
  const wanted = useDeliveryType()
  const wilayas = useWilayas()
  const selected = wilayas.data?.find((w) => String(w.code) === code)
  const deskPrice = selected?.desk_price ?? null
  // Fall back to home delivery where there is no office, without forgetting the preference.
  const delivery: DeliveryType = wanted === "desk" && deskPrice !== null ? "desk" : "home"
  return {
    code: selected ? code : "",
    selected,
    deskPrice,
    delivery,
    fee: delivery === "desk" ? deskPrice : (selected?.price ?? null),
    wilayas: wilayas.data ?? [],
    loading: wilayas.loading,
  }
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
