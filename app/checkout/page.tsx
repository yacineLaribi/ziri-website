"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { apiFetch, formatDZD, Order } from "@/lib/api"
import { CartItem, clearCart, getCart } from "@/lib/cart"
import { CheckCircle2, Lock } from "lucide-react"

export default function CheckoutPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null)

  const [formData, setFormData] = useState({
    customer_name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    wilaya: "Algiers",
  })

  useEffect(() => {
    setCartItems(getCart())
  }, [])

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (cartItems.length === 0) {
      setError("Your cart is empty.")
      return
    }
    setError("")
    setSubmitting(true)
    try {
      const res = await apiFetch<{ order: Order }>("/orders/", {
        method: "POST",
        body: JSON.stringify({
          ...formData,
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
      <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-[#17120f] border border-[#d8b36a]/30 rounded-2xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#d8b36a] mx-auto" />
          <h1 className="font-serif text-3xl text-[#f7f1e7]">Order Confirmed</h1>
          <p className="text-sm text-[#dabf8f]">
            Thank you, {confirmedOrder.customer_name}. Your order{" "}
            <strong className="text-[#d8b36a]">{confirmedOrder.order_number}</strong> has been received.
          </p>
          <p className="font-serif text-2xl text-[#d8b36a]">
            Total: {formatDZD(confirmedOrder.total)}
          </p>
          <div className="pt-4 flex flex-col gap-2">
            <Link
              href="/products"
              className="py-3 rounded-xl bg-[#d8b36a] text-[#120e0b] text-sm font-semibold"
            >
              Continue Shopping
            </Link>
            <Link href="/" className="text-xs text-[#dabf8f] hover:text-[#d8b36a] py-2">
              Return Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0d0b09] bg-[radial-gradient(ellipse_at_top,_rgba(216,179,106,0.12),_transparent_55%)] text-[#f7f1e7]">
      <header className="border-b border-[#d8b36a]/20 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <Link href="/" className="flex items-center gap-3">
          <img src="/logo.png" alt="Ziri logo" className="h-10 w-auto" />
          <span className="font-serif text-xl tracking-wider">ZIRI</span>
        </Link>
        <Link href="/cart" className="text-sm text-[#dabf8f] hover:text-[#d8b36a]">
          ← Back to Cart
        </Link>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <h1 className="font-serif text-4xl mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-2 bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-2xl mb-2">Delivery Details (Algeria)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">Full Name</label>
                <input
                  required
                  value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">Phone</label>
                <input
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="0555 00 00 00"
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">Wilaya</label>
                <input
                  required
                  value={formData.wilaya}
                  onChange={(e) => setFormData({ ...formData, wilaya: e.target.value })}
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">City / Commune</label>
                <input
                  required
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">Street Address</label>
                <input
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-[#c64d41] bg-[#c64d41]/10 border border-[#c64d41]/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || cartItems.length === 0}
              className="w-full py-3.5 rounded-xl bg-[#d8b36a] text-[#120e0b] font-semibold text-sm hover:bg-[#e5c37d] transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              {submitting ? "Placing Order..." : `Confirm Order (${formatDZD(subtotal)})`}
            </button>
          </form>

          <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-6 h-fit space-y-4">
            <h2 className="font-serif text-2xl">Summary</h2>
            <div className="space-y-3 border-b border-[#d8b36a]/20 pb-4">
              {cartItems.map((item) => (
                <div key={item.id} className="flex justify-between text-xs">
                  <div>
                    <p className="text-[#f7f1e7] font-medium">
                      {item.quantity}x {item.name}
                    </p>
                    <p className="text-[#dabf8f]">
                      {Object.entries(item.selected_specs || {})
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(", ")}
                    </p>
                  </div>
                  <span className="text-[#d8b36a]">{formatDZD(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-serif text-2xl">
              <span>Total</span>
              <span className="text-[#d8b36a]">{formatDZD(subtotal)}</span>
            </div>
            <p className="text-xs text-[#dabf8f]">Cash on Delivery across all 58 Wilayas.</p>
          </div>
        </div>
      </main>
    </div>
  )
}
