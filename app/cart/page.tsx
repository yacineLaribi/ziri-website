"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { formatDZD } from "@/lib/api"
import { CartItem, getCart, removeFromCart, updateCartQuantity } from "@/lib/cart"
import { ZiriLoader } from "@/components/ziri-loader"
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react"

export default function CartPage() {
  const router = useRouter()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    setCartItems(getCart())
    setLoaded(true)
  }, [])

  const handleQty = (id: string, delta: number) => {
    setCartItems(updateCartQuantity(id, delta))
  }

  const handleRemove = (id: string) => {
    setCartItems(removeFromCart(id))
  }

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  return (
    <div className="min-h-screen ziri-zellij-bg text-[#f7f1e7]">
      <header className="sticky top-0 z-40 bg-[#0d0b09]/55 backdrop-blur-md border-b border-[#d8b36a]/20">
        <div className="px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <Link href="/" className="flex items-center gap-3">
          <img src="/logo.png" alt="Ziri logo" className="h-10 w-auto" />
          <span className="font-serif text-xl tracking-wider">ZIRI</span>
        </Link>
        <div className="flex items-center gap-5 text-sm">
          <Link href="/products" className="text-[#dabf8f] hover:text-[#d8b36a]">
            Continue Shopping
          </Link>
        </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <h1 className="font-serif text-4xl mb-8">Your Cart</h1>

        {!loaded ? (
          <ZiriLoader />
        ) : cartItems.length === 0 ? (
          <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-12 text-center space-y-4">
            <ShoppingBag className="w-10 h-10 text-[#d8b36a] mx-auto" />
            <h2 className="font-serif text-2xl">Your cart is empty</h2>
            <p className="text-sm text-[#dabf8f]">
              Explore our Algerian heritage collection to add pieces.
            </p>
            <Link
              href="/products"
              className="inline-block mt-2 px-6 py-3 rounded-xl bg-[#d8b36a] text-[#120e0b] text-sm font-semibold"
            >
              Browse Collection
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-4 flex items-center gap-4"
                >
                  <img
                    src={item.image || "/placeholder.jpg"}
                    alt={item.name}
                    className="w-20 h-24 rounded-xl object-cover border border-[#d8b36a]/20"
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/product/${item.slug}`}
                      className="font-serif text-xl text-[#f7f1e7] hover:text-[#d8b36a] block truncate"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-[#dabf8f] mt-0.5">
                      {Object.entries(item.selected_specs || {})
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(" • ") || "Standard"}
                    </p>
                    <p className="text-sm text-[#d8b36a] font-medium mt-1">
                      {formatDZD(item.price)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl">
                      <button
                        type="button"
                        onClick={() => handleQty(item.id, -1)}
                        className="p-2 text-[#dabf8f] hover:text-[#f7f1e7]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => handleQty(item.id, 1)}
                        className="p-2 text-[#dabf8f] hover:text-[#f7f1e7]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="p-2 rounded-xl text-[#c64d41] hover:bg-[#c64d41]/15"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-6 h-fit space-y-4">
              <h2 className="font-serif text-2xl">Order Summary</h2>
              <div className="space-y-2 text-sm border-b border-[#d8b36a]/20 pb-4">
                <div className="flex justify-between">
                  <span className="text-[#dabf8f]">Subtotal</span>
                  <span>{formatDZD(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#dabf8f]">Delivery (Algeria)</span>
                  <span className="text-[#d8b36a]">Free</span>
                </div>
              </div>
              <div className="flex justify-between font-serif text-2xl">
                <span>Total</span>
                <span className="text-[#d8b36a]">{formatDZD(subtotal)}</span>
              </div>
              <button
                type="button"
                onClick={() => router.push("/checkout")}
                className="w-full py-3.5 rounded-xl bg-[#d8b36a] text-[#120e0b] font-semibold text-sm hover:bg-[#e5c37d] transition flex items-center justify-center gap-2"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
