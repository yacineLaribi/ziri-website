"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { apiFetch, formatDZD, Order } from "@/lib/api"
import { CartItem, clearCart, getCart } from "@/lib/cart"
import { CheckCircle2, Lock } from "lucide-react"

// Static Algeria geodata (69 wilayas, 1,541 communes) served by jsDelivr, no backend load
const GEO_URL = "https://cdn.jsdelivr.net/npm/geoalgeria@2.7.0/data/ecommerce/communes.json"

type GeoCommune = {
  id: number
  commune_name_fr: string
  commune_name_ar: string
  wilaya_code: number
  wilaya_name_fr: string
  wilaya_name_ar: string
}
type Wilaya = { code: number; name: string; name_ar: string }
type Commune = { id: number; name: string; name_ar: string }

// Fetched once per page load, shared between renders
let geoPromise: Promise<GeoCommune[]> | null = null
const loadGeo = () => {
  if (!geoPromise) {
    geoPromise = fetch(GEO_URL).then((r) => {
      if (!r.ok) throw new Error("geo")
      return r.json() as Promise<GeoCommune[]>
    })
    geoPromise.catch(() => {
      geoPromise = null
    })
  }
  return geoPromise
}

const inputClass =
  "w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-3 text-sm text-[#f7f1e7] placeholder:text-[#dabf8f]/40 focus:outline-none focus:border-[#d8b36a] focus:ring-1 focus:ring-[#d8b36a] disabled:opacity-50 disabled:cursor-not-allowed"
const labelClass = "block text-sm text-[#dabf8f] mb-1.5"

export default function CheckoutPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [mounted, setMounted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null)

  const [geo, setGeo] = useState<GeoCommune[]>([])
  const [rates, setRates] = useState<Record<string, number>>({})
  const [loadingGeo, setLoadingGeo] = useState(true)

  const [formData, setFormData] = useState({
    customer_name: "",
    email: "",
    phone: "",
    address: "",
    wilaya_code: "",
    commune_id: "",
  })

  useEffect(() => {
    setCartItems(getCart())
    setMounted(true)
  }, [])

  useEffect(() => {
    Promise.all([loadGeo(), apiFetch<{ rates: Record<string, number> }>("/shipping-rates/")])
      .then(([communesRes, ratesRes]) => {
        setGeo(communesRes)
        setRates(ratesRes.rates)
      })
      .catch(() => setError("Could not load delivery locations. Please refresh the page."))
      .finally(() => setLoadingGeo(false))
  }, [])

  const wilayas = useMemo<Wilaya[]>(() => {
    const seen = new Map<number, Wilaya>()
    geo.forEach((c) => {
      if (!seen.has(c.wilaya_code)) {
        seen.set(c.wilaya_code, {
          code: c.wilaya_code,
          name: c.wilaya_name_fr,
          name_ar: c.wilaya_name_ar,
        })
      }
    })
    return Array.from(seen.values()).sort((a, b) => a.code - b.code)
  }, [geo])

  const communes = useMemo<Commune[]>(() => {
    if (!formData.wilaya_code) return []
    return geo
      .filter((c) => String(c.wilaya_code) === formData.wilaya_code)
      .map((c) => ({ id: c.id, name: c.commune_name_fr, name_ar: c.commune_name_ar }))
      .sort((a, b) => a.name.localeCompare(b.name, "fr"))
  }, [geo, formData.wilaya_code])

  const selectedWilaya = wilayas.find((w) => String(w.code) === formData.wilaya_code)
  const selectedCommune = communes.find((c) => String(c.id) === formData.commune_id)

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const shipping = selectedWilaya && rates[selectedWilaya.code] != null ? rates[selectedWilaya.code] : null
  const total = subtotal + (shipping ?? 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (cartItems.length === 0) {
      setError("Your cart is empty.")
      return
    }
    if (!selectedWilaya || !selectedCommune) {
      setError("Please choose your wilaya and commune.")
      return
    }
    if (shipping === null) {
      setError("Delivery price is unavailable for this wilaya. Please refresh and try again.")
      return
    }
    setError("")
    setSubmitting(true)
    try {
      const res = await apiFetch<{ order: Order }>("/orders/", {
        method: "POST",
        body: JSON.stringify({
          customer_name: formData.customer_name,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          wilaya: selectedWilaya.name,
          wilaya_code: selectedWilaya.code,
          city: selectedCommune.name,
          commune_id: selectedCommune.id,
          items: cartItems.map((i) => ({
            product_id: i.product_id,
            product_name: i.name,
            quantity: i.quantity,
            price: i.price,
            selected_specs: i.selected_specs,
          })),
        }),
      })
      clearCart()
      setCartItems([])
      setConfirmedOrder(res.order)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not place order")
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmedOrder) {
    return (
      <div className="min-h-screen bg-[#0d0b09] bg-[radial-gradient(ellipse_at_top,_rgba(216,179,106,0.14),_transparent_55%)] text-[#f7f1e7] flex items-center justify-center px-4 sm:px-6">
        <div className="max-w-md w-full bg-[#17120f] border border-[#d8b36a]/30 rounded-2xl p-8 text-center space-y-4">
          <img src="/logo.png" alt="Ziri" className="h-24 w-auto object-contain mx-auto -my-3" />
          <CheckCircle2 className="w-12 h-12 text-[#d8b36a] mx-auto" />
          <h1 className="font-serif text-3xl text-[#f7f1e7]">Order confirmed</h1>
          <p className="text-sm text-[#dabf8f] leading-relaxed">
            Thank you, {confirmedOrder.customer_name}. Your order{" "}
            <strong className="text-[#d8b36a]">{confirmedOrder.order_number}</strong> has been received.
          </p>
          <p className="font-serif text-2xl text-[#d8b36a]">{formatDZD(confirmedOrder.total)}</p>
          <p className="text-xs text-[#dabf8f]/70">Pay in cash when your order arrives.</p>
          <div className="pt-4 flex flex-col gap-2">
            <Link
              href="/products"
              className="py-3 rounded-xl bg-[#d8b36a] text-[#120e0b] text-sm font-semibold hover:bg-[#e5c37d] transition"
            >
              Continue shopping
            </Link>
            <Link href="/" className="text-sm text-[#dabf8f] hover:text-[#d8b36a] py-2 transition">
              Return home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0d0b09] bg-[radial-gradient(ellipse_at_top,_rgba(216,179,106,0.12),_transparent_55%)] text-[#f7f1e7]">
      <header className="sticky top-0 z-30 border-b border-[#d8b36a]/20 bg-[#0d0b09]/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between">
          {/* The wordmark is already inside logo.png, so no duplicate text next to it */}
          <Link href="/" aria-label="Ziri home" className="flex items-center">
            <img src="/logo.png" alt="Ziri" className="h-20 md:h-24 w-auto object-contain -my-3" />
          </Link>
          <Link href="/cart" className="text-sm text-[#dabf8f] hover:text-[#d8b36a] transition">
            ← Back to cart
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        <h1 className="font-serif text-4xl md:text-5xl mb-8">Checkout</h1>

        {mounted && cartItems.length === 0 ? (
          <div className="bg-[#17120f] border border-[#d8b36a]/20 rounded-2xl p-10 text-center space-y-4">
            <p className="text-sm text-[#dabf8f]">Your cart is empty.</p>
            <Link
              href="/products"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#d8b36a] text-[#120e0b] text-sm font-semibold hover:bg-[#e5c37d] transition"
            >
              Browse the collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-2 bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5 sm:p-6 space-y-5"
            >
              <h2 className="font-serif text-2xl">Delivery details</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="customer_name" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="customer_name"
                    required
                    autoComplete="name"
                    value={formData.customer_name}
                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="phone" className={labelClass}>
                    Phone
                  </label>
                  <input
                    id="phone"
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="0555 00 00 00"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className={labelClass}>
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wilaya" className={labelClass}>
                    Wilaya
                  </label>
                  <select
                    id="wilaya"
                    required
                    disabled={loadingGeo}
                    value={formData.wilaya_code}
                    onChange={(e) =>
                      setFormData({ ...formData, wilaya_code: e.target.value, commune_id: "" })
                    }
                    className={inputClass}
                  >
                    <option value="">{loadingGeo ? "Loading wilayas..." : "Select your wilaya"}</option>
                    {wilayas.map((w) => (
                      <option key={w.code} value={w.code}>
                        {String(w.code).padStart(2, "0")} - {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="commune" className={labelClass}>
                    Commune
                  </label>
                  <select
                    id="commune"
                    required
                    disabled={!formData.wilaya_code || loadingGeo}
                    value={formData.commune_id}
                    onChange={(e) => setFormData({ ...formData, commune_id: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">
                      {!formData.wilaya_code
                        ? "Choose a wilaya first"
                        : "Select your commune"}
                    </option>
                    {communes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="address" className={labelClass}>
                  Street address
                </label>
                <input
                  id="address"
                  required
                  autoComplete="street-address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, building, landmark"
                  className={inputClass}
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-sm text-[#e0524c] bg-[#c64d41]/10 border border-[#c64d41]/30 rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || cartItems.length === 0}
                className="w-full py-3.5 rounded-xl bg-[#d8b36a] text-[#120e0b] font-semibold text-sm hover:bg-[#e5c37d] transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b36a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#17120f]"
              >
                <Lock className="w-4 h-4" />
                {submitting ? "Placing order..." : `Confirm order (${formatDZD(total)})`}
              </button>
              <p className="text-xs text-center text-[#dabf8f]/70">
                Cash on delivery across all 69 wilayas.
              </p>
            </form>

            <aside className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5 sm:p-6 space-y-4 lg:sticky lg:top-28">
              <h2 className="font-serif text-2xl">Summary</h2>
              <div className="space-y-4 border-b border-[#d8b36a]/20 pb-4">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex gap-3 text-sm">
                    <img
                      src={item.image || "/placeholder.jpg"}
                      alt={item.name}
                      className="w-14 h-[4.5rem] rounded-lg object-cover border border-[#d8b36a]/20 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[#f7f1e7] font-medium truncate">{item.name}</p>
                      <p className="text-xs text-[#dabf8f] capitalize">
                        {Object.entries(item.selected_specs || {})
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(", ")}
                      </p>
                      <p className="text-xs text-[#dabf8f]/70 mt-0.5">Qty {item.quantity}</p>
                    </div>
                    <span className="text-[#d8b36a] whitespace-nowrap">
                      {formatDZD(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#dabf8f]">
                  <span>Subtotal</span>
                  <span className="text-[#f7f1e7]">{formatDZD(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#dabf8f]">
                  <span>Delivery{selectedWilaya ? ` to ${selectedWilaya.name}` : ""}</span>
                  <span className="text-[#f7f1e7]">
                    {shipping === null ? "Select your wilaya" : formatDZD(shipping)}
                  </span>
                </div>
              </div>

              <div className="flex justify-between font-serif text-2xl pt-3 border-t border-[#d8b36a]/20">
                <span>Total</span>
                <span className="text-[#d8b36a]">{formatDZD(total)}</span>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}