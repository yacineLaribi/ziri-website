import type { DeliveryType, OrderStatus } from "./api"

export function formatDZD(amount: number): string {
  return `${Math.round(amount).toLocaleString("en-US")} DA`
}

export function formatDate(iso: string, withTime = false): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Algiers",
  }).format(new Date(iso))
}

/** "DenimBlue" reads as "Denim Blue"; the stored value is left untouched. */
export function humanize(value: string): string {
  return value.replace(/([a-z])([A-Z])/g, "$1 $2")
}

export function describeSpecs(specs: Record<string, string> | undefined): string {
  return Object.entries(specs || {})
    .map(([name, value]) => `${name}: ${humanize(value)}`)
    .join(" · ")
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}

/** Status names: what staff see, and what the customer is told. */
export const ORDER_STATUS: Record<OrderStatus, { label: string; customer: string }> = {
  pending: { label: "New", customer: "Order received" },
  processing: { label: "Preparing", customer: "Being prepared" },
  shipped: { label: "Shipped", customer: "On its way" },
  completed: { label: "Delivered", customer: "Delivered" },
  cancelled: { label: "Cancelled", customer: "Cancelled" },
}

export const ORDER_FLOW: OrderStatus[] = ["pending", "processing", "shipped", "completed"]

/** Algerian number to international form for wa.me links. */
export function whatsappUrl(phone: string): string {
  return `https://wa.me/213${phone.replace(/\D/g, "").replace(/^(213|0)/, "")}`
}

/** "Delivery to Alger" or "Office pickup in Alger". */
export const describeDelivery = (type: DeliveryType, place: string) =>
  type === "desk" ? `Office pickup in ${place}` : `Delivery to ${place}`
