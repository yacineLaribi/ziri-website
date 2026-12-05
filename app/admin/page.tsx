"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingBag,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Search,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  X,
  Lock,
  Upload,
  Link2,
} from "lucide-react"
import { apiFetch, Category, formatDZD, Order, Product, SpecField, uploadProductImage } from "@/lib/api"

type TabType = "overview" | "products" | "categories" | "orders"

interface DashboardStats {
  total_revenue: number
  total_orders: number
  total_products: number
  total_categories: number
  low_stock: number
  total_units_sold: number
  orders_by_status: { status: string; count: number }[]
  category_breakdown: { name: string; product_count: number; total_stock: number; total_sold: number }[]
  top_products: { id: number; name: string; category_name: string; price: number; sold: number; stock: number }[]
  recent_orders: Order[]
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [username, setUsername] = useState("")
  const [loginForm, setLoginForm] = useState({ username: "", password: "" })
  const [loginError, setLoginError] = useState("")
  const [loginLoading, setLoginLoading] = useState(false)

  const [activeTab, setActiveTab] = useState<TabType>("overview")
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [toast, setToast] = useState<string | null>(null)

  // Category Modal State
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [catForm, setCatForm] = useState({
    name: "",
    description: "",
    image: "",
    specifications_schema: [{ name: "Size", options: ["S", "M", "L", "XL"] }] as SpecField[],
  })

  // Product Modal State
  const [prodModalOpen, setProdModalOpen] = useState(false)
  const [editingProd, setEditingProd] = useState<Product | null>(null)
  const [prodForm, setProdForm] = useState({
    name: "",
    category_id: 0,
    price: "",
    original_price: "",
    stock: "10",
    badge: "",
    image: "",
    images: [] as string[],
    description: "",
    is_featured: false,
    spec_images: {} as Record<string, string>,
    specifications: {} as Record<string, string[]>,
  })
  const [imageUrlInput, setImageUrlInput] = useState("")
  const [uploadingImage, setUploadingImage] = useState(false)

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3500)
  }

  const loadAllData = async () => {
    try {
      const [s, c, p, o] = await Promise.all([
        apiFetch<DashboardStats>("/dashboard/stats/"),
        apiFetch<{ categories: Category[] }>("/categories/"),
        apiFetch<{ products: Product[] }>("/products/"),
        apiFetch<{ orders: Order[] }>("/orders/"),
      ])
      setStats(s)
      setCategories(c.categories)
      setProducts(p.products)
      setOrders(o.orders)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    apiFetch<{ authenticated: boolean; username?: string }>("/auth/me/")
      .then((res) => {
        setAuthenticated(res.authenticated)
        if (res.username) setUsername(res.username)
        if (res.authenticated) loadAllData()
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setAuthChecked(true))
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError("")
    setLoginLoading(true)
    try {
      const res = await apiFetch<{ authenticated: boolean; username: string }>("/auth/login/", {
        method: "POST",
        body: JSON.stringify(loginForm),
      })
      setAuthenticated(res.authenticated)
      setUsername(res.username)
      await loadAllData()
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "Login failed")
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogout = async () => {
    await apiFetch("/auth/logout/", { method: "POST" })
    setAuthenticated(false)
    setUsername("")
  }

  // Category CRUD
  const openNewCategory = () => {
    setEditingCat(null)
    setCatForm({
      name: "",
      description: "",
      image: "",
      specifications_schema: [{ name: "Size", options: ["S", "M", "L", "XL"] }],
    })
    setCatModalOpen(true)
  }

  const openEditCategory = (cat: Category) => {
    setEditingCat(cat)
    setCatForm({
      name: cat.name,
      description: cat.description,
      image: cat.image,
      specifications_schema: cat.specifications_schema?.length
        ? cat.specifications_schema
        : [{ name: "Size", options: ["S", "M", "L"] }],
    })
    setCatModalOpen(true)
  }

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingCat) {
        await apiFetch(`/categories/${editingCat.id}/`, {
          method: "PUT",
          body: JSON.stringify(catForm),
        })
        showToast("Category updated")
      } else {
        await apiFetch("/categories/", {
          method: "POST",
          body: JSON.stringify(catForm),
        })
        showToast("Category created")
      }
      setCatModalOpen(false)
      await loadAllData()
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Error saving category")
    }
  }

  const deleteCategory = async (id: number) => {
    if (!confirm("Delete this category and its products?")) return
    await apiFetch(`/categories/${id}/`, { method: "DELETE" })
    showToast("Category deleted")
    await loadAllData()
  }

  // Product CRUD
  const openNewProduct = () => {
    const firstCat = categories[0]
    setEditingProd(null)
    setImageUrlInput("")
    setProdForm({
      name: "",
      category_id: firstCat?.id || 0,
      price: "",
      original_price: "",
      stock: "15",
      badge: "NEW",
      image: "",
      images: [],
      description: "",
      is_featured: false,
      spec_images: {},
      specifications: {},
    })
    setProdModalOpen(true)
  }

  const openEditProduct = (prod: Product) => {
    setEditingProd(prod)
    setImageUrlInput("")
    setProdForm({
      name: prod.name,
      category_id: prod.category_id,
      price: String(prod.price),
      original_price: prod.original_price ? String(prod.original_price) : "",
      stock: String(prod.stock),
      badge: prod.badge || "",
      image: prod.image || "",
      images: prod.images?.length ? prod.images : prod.image ? [prod.image] : [],
      description: prod.description || "",
      is_featured: prod.is_featured,
      spec_images: prod.spec_images || {},
      specifications: prod.specifications || {},
    })
    setProdModalOpen(true)
  }

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = {
        ...prodForm,
        price: Number(prodForm.price),
        original_price: prodForm.original_price ? Number(prodForm.original_price) : null,
        stock: Number(prodForm.stock),
      }
      if (editingProd) {
        await apiFetch(`/products/${editingProd.id}/`, {
          method: "PUT",
          body: JSON.stringify(payload),
        })
        showToast("Product updated")
      } else {
        await apiFetch("/products/", {
          method: "POST",
          body: JSON.stringify(payload),
        })
        showToast("Product created")
      }
      setProdModalOpen(false)
      await loadAllData()
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Error saving product")
    }
  }

  const deleteProduct = async (id: number) => {
    if (!confirm("Delete this product?")) return
    await apiFetch(`/products/${id}/`, { method: "DELETE" })
    showToast("Product deleted")
    await loadAllData()
  }

  // Order CRUD
  const updateOrderStatus = async (id: number, status: Order["status"]) => {
    await apiFetch(`/orders/${id}/`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    })
    showToast(`Order marked as ${status}`)
    await loadAllData()
  }

  const deleteOrder = async (id: number) => {
    if (!confirm("Delete this order?")) return
    await apiFetch(`/orders/${id}/`, { method: "DELETE" })
    showToast("Order deleted")
    await loadAllData()
  }

  const selectedCategoryObj = categories.find((c) => c.id === Number(prodForm.category_id))

  const toggleProductSpecOption = (specName: string, option: string) => {
    const current = prodForm.specifications[specName] || []
    const exists = current.includes(option)
    const updated = exists ? current.filter((o) => o !== option) : [...current, option]
    setProdForm({
      ...prodForm,
      specifications: {
        ...prodForm.specifications,
        [specName]: updated,
      },
    })
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7] flex items-center justify-center">
        <p className="text-[#dabf8f] tracking-widest uppercase text-xs">Loading Ziri Atelier...</p>
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7] flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-[#17120f] border border-[#d8b36a]/30 rounded-2xl p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center mb-8">
            <img src="/logo.png" alt="Ziri logo" className="h-14 w-auto mb-3" />
            <h1 className="font-serif text-3xl text-[#f7f1e7] tracking-wide">ZIRI ADMIN</h1>
            <p className="text-xs uppercase tracking-[0.22em] text-[#dabf8f] mt-1">
              Born under the Algerian moon
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#dabf8f] mb-1.5">
                Username
              </label>
              <input
                type="text"
                required
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                placeholder="admin"
                className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-4 py-3 text-sm text-[#f7f1e7] focus:outline-none focus:border-[#d8b36a]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#dabf8f] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="••••••••"
                className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-4 py-3 text-sm text-[#f7f1e7] focus:outline-none focus:border-[#d8b36a]"
              />
            </div>

            {loginError && (
              <p className="text-xs text-[#c64d41] bg-[#c64d41]/10 border border-[#c64d41]/30 rounded-lg px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full bg-[#d8b36a] text-[#120e0b] font-semibold py-3 rounded-xl hover:bg-[#e5c37d] transition flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {loginLoading ? "Signing in..." : "Enter Atelier Dashboard"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#d8b36a]/15 flex items-center justify-between text-xs text-[#dabf8f]">
            <Link href="/" className="hover:text-[#d8b36a]">
              ← Back to Storefront
            </Link>
            <span>Default: admin / ziri2026</span>
          </div>
        </div>
      </div>
    )
  }

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category_name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <div className="min-h-screen bg-[#0d0b09] text-[#f7f1e7] flex">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0f0d0b] border-r border-[#d8b36a]/20 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-[#d8b36a]/20">
            <Link href="/" className="flex items-center gap-3">
              <img src="/logo.png" alt="Ziri logo" className="h-10 w-auto" />
              <div>
                <span className="font-serif text-xl tracking-wider text-[#f7f1e7] block leading-none">
                  ZIRI
                </span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-[#dabf8f]">
                  Atelier Admin
                </span>
              </div>
            </Link>
            <p className="text-[11px] text-[#dabf8f]/80 mt-3 italic">
              &ldquo;Born under the Algerian moon&rdquo;
            </p>
          </div>

          <nav className="p-4 space-y-1.5">
            <button
              onClick={() => setActiveTab("overview")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                activeTab === "overview"
                  ? "bg-[#d8b36a] text-[#120e0b]"
                  : "text-[#f7f1e7]/80 hover:bg-[#17120f]"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab("products")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                activeTab === "products"
                  ? "bg-[#d8b36a] text-[#120e0b]"
                  : "text-[#f7f1e7]/80 hover:bg-[#17120f]"
              }`}
            >
              <Package className="w-4 h-4" />
              Products ({products.length})
            </button>
            <button
              onClick={() => setActiveTab("categories")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                activeTab === "categories"
                  ? "bg-[#d8b36a] text-[#120e0b]"
                  : "text-[#f7f1e7]/80 hover:bg-[#17120f]"
              }`}
            >
              <Tags className="w-4 h-4" />
              Categories & Specs ({categories.length})
            </button>
            <button
              onClick={() => setActiveTab("orders")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                activeTab === "orders"
                  ? "bg-[#d8b36a] text-[#120e0b]"
                  : "text-[#f7f1e7]/80 hover:bg-[#17120f]"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Orders ({orders.length})
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-[#d8b36a]/20 space-y-2">
          <a
            href="https://www.instagram.com/ziri.collection.dz/?hl=en"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#17120f] border border-[#d8b36a]/20 text-xs text-[#dabf8f] hover:border-[#d8b36a]"
          >
            <span>@ziri.collection.dz</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <div className="flex items-center justify-between px-4 py-2 text-xs text-[#dabf8f]">
            <span>Signed in: {username}</span>
            <button
              onClick={handleLogout}
              className="text-[#c64d41] hover:underline flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#17120f] border border-[#d8b36a] text-[#f7f1e7] px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-sm">
            <CheckCircle2 className="w-4 h-4 text-[#d8b36a]" />
            {toast}
          </div>
        )}

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-serif text-3xl text-[#f7f1e7]">Atelier Overview</h1>
                <p className="text-sm text-[#dabf8f]">
                  Live metrics from your Django backend
                </p>
              </div>
              <Link
                href="/"
                className="px-4 py-2 rounded-xl border border-[#d8b36a]/30 text-xs uppercase tracking-wider text-[#d8b36a] hover:bg-[#d8b36a]/10"
              >
                View Storefront →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5">
                <span className="text-xs uppercase tracking-wider text-[#dabf8f]">Total Revenue</span>
                <p className="font-serif text-2xl text-[#d8b36a] mt-2">
                  {formatDZD(stats?.total_revenue ?? 0)}
                </p>
              </div>
              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5">
                <span className="text-xs uppercase tracking-wider text-[#dabf8f]">Total Orders</span>
                <p className="font-serif text-2xl text-[#f7f1e7] mt-2">
                  {stats?.total_orders ?? 0}
                </p>
              </div>
              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5">
                <span className="text-xs uppercase tracking-wider text-[#dabf8f]">Units Sold</span>
                <p className="font-serif text-2xl text-[#f7f1e7] mt-2">
                  {stats?.total_units_sold ?? 0}
                </p>
              </div>
              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5">
                <span className="text-xs uppercase tracking-wider text-[#dabf8f]">Products</span>
                <p className="font-serif text-2xl text-[#f7f1e7] mt-2">
                  {stats?.total_products ?? 0}
                </p>
              </div>
              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5">
                <span className="text-xs uppercase tracking-wider text-[#dabf8f] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#c64d41]" />
                  Low Stock (≤5)
                </span>
                <p className="font-serif text-2xl text-[#c64d41] mt-2">
                  {stats?.low_stock ?? 0}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5 space-y-3">
                <h2 className="font-serif text-xl">Orders by Status</h2>
                {(stats?.orders_by_status || []).map((st) => {
                  const pct = stats?.total_orders ? Math.round((st.count / stats.total_orders) * 100) : 0
                  return (
                    <div key={st.status} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="capitalize text-[#f7f1e7]">{st.status}</span>
                        <span className="text-[#dabf8f]">{st.count} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-[#0d0b09] rounded-full overflow-hidden">
                        <div className="h-full bg-[#d8b36a]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5 space-y-3">
                <h2 className="font-serif text-xl">Category Breakdown</h2>
                <div className="space-y-2.5">
                  {(stats?.category_breakdown || []).map((cb) => (
                    <div key={cb.name} className="flex items-center justify-between text-xs border-b border-[#d8b36a]/10 pb-2">
                      <div>
                        <p className="font-medium text-[#f7f1e7]">{cb.name}</p>
                        <p className="text-[#dabf8f]">{cb.product_count} products</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[#d8b36a]">{cb.total_sold} sold</p>
                        <p className="text-[#dabf8f]">{cb.total_stock} in stock</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5 space-y-3">
                <h2 className="font-serif text-xl">Top Selling Pieces</h2>
                <div className="space-y-2.5">
                  {(stats?.top_products || []).map((tp) => (
                    <div key={tp.id} className="flex items-center justify-between text-xs border-b border-[#d8b36a]/10 pb-2">
                      <div>
                        <p className="font-medium text-[#f7f1e7]">{tp.name}</p>
                        <p className="text-[#dabf8f]">{tp.category_name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[#d8b36a]">{formatDZD(tp.price)}</p>
                        <p className="text-[#dabf8f]">{tp.sold} sold</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-6">
              <h2 className="font-serif text-xl mb-4">Recent Orders</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-[#dabf8f]">No orders yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase text-[#dabf8f] border-b border-[#d8b36a]/20">
                      <tr>
                        <th className="py-3">Order</th>
                        <th className="py-3">Customer</th>
                        <th className="py-3">City</th>
                        <th className="py-3">Total</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#d8b36a]/10">
                      {orders.slice(0, 5).map((o) => (
                        <tr key={o.id}>
                          <td className="py-3 font-medium text-[#d8b36a]">{o.order_number}</td>
                          <td className="py-3">{o.customer_name}</td>
                          <td className="py-3 text-[#dabf8f]">{o.city}</td>
                          <td className="py-3">{formatDZD(o.total)}</td>
                          <td className="py-3 capitalize">{o.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Products Tab */}
        {activeTab === "products" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl">Products</h1>
                <p className="text-sm text-[#dabf8f]">
                  Manage inventory & category-specific specifications
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#dabf8f] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-[#17120f] border border-[#d8b36a]/30 rounded-xl pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-[#d8b36a]"
                  />
                </div>
                <button
                  onClick={openNewProduct}
                  className="bg-[#d8b36a] text-[#120e0b] px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-[#e5c37d]"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>
            </div>

            <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-[#dabf8f] bg-[#0f0d0b] border-b border-[#d8b36a]/20">
                  <tr>
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Stock</th>
                    <th className="px-5 py-3.5">Specifications</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d8b36a]/10">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#1d1713]/60">
                      <td className="px-5 py-3.5 font-medium flex items-center gap-3">
                        {p.image && (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover border border-[#d8b36a]/20"
                          />
                        )}
                        <div>
                          <p>{p.name}</p>
                          {p.badge && (
                            <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-[#d8b36a]/20 text-[#d8b36a]">
                              {p.badge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#dabf8f]">{p.category_name}</td>
                      <td className="px-5 py-3.5">{formatDZD(p.price)}</td>
                      <td className="px-5 py-3.5">
                        <span className={p.stock <= 5 ? "text-[#c64d41] font-semibold" : ""}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#dabf8f]">
                        {Object.entries(p.specifications || {})
                          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
                          .join(" • ") || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => openEditProduct(p)}
                          className="p-2 rounded-lg hover:bg-[#d8b36a]/15 text-[#d8b36a]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteProduct(p.id)}
                          className="p-2 rounded-lg hover:bg-[#c64d41]/15 text-[#c64d41]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Categories & Specs Tab */}
        {activeTab === "categories" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-serif text-3xl">Categories & Specifications</h1>
                <p className="text-sm text-[#dabf8f]">
                  Define custom size/spec schemas per category (e.g., Waist for Jeans, EU Size for Baskets)
                </p>
              </div>
              <button
                onClick={openNewCategory}
                className="bg-[#d8b36a] text-[#120e0b] px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-[#e5c37d]"
              >
                <Plus className="w-4 h-4" />
                Add Category
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {cat.image && (
                          <img
                            src={cat.image}
                            alt={cat.name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#d8b36a]/25 mb-3"
                          />
                        )}
                        <h3 className="font-serif text-xl text-[#f7f1e7]">{cat.name}</h3>
                        <p className="text-xs text-[#dabf8f] mt-0.5">
                          {cat.product_count} products
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEditCategory(cat)}
                          className="p-1.5 rounded-lg hover:bg-[#d8b36a]/15 text-[#d8b36a]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteCategory(cat.id)}
                          className="p-1.5 rounded-lg hover:bg-[#c64d41]/15 text-[#c64d41]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-[#f7f1e7]/70 mt-2">{cat.description}</p>

                    <div className="mt-4 pt-3 border-t border-[#d8b36a]/15 space-y-2">
                      <span className="text-[10px] uppercase tracking-wider text-[#d8b36a]">
                        Specification Schema
                      </span>
                      {(cat.specifications_schema || []).map((spec, idx) => (
                        <div key={idx} className="text-xs">
                          <span className="font-semibold text-[#f7f1e7]">{spec.name}: </span>
                          <span className="text-[#dabf8f]">{spec.options.join(", ")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Orders Tab */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl">Orders</h1>
              <p className="text-sm text-[#dabf8f]">Track and update customer orders</p>
            </div>

            <div className="bg-[#17120f] border border-[#d8b36a]/25 rounded-2xl overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-[#dabf8f] bg-[#0f0d0b] border-b border-[#d8b36a]/20">
                  <tr>
                    <th className="px-5 py-3.5">Order #</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Items</th>
                    <th className="px-5 py-3.5">Total</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d8b36a]/10">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-5 py-3.5 font-medium text-[#d8b36a]">{o.order_number}</td>
                      <td className="px-5 py-3.5">
                        <p>{o.customer_name}</p>
                        <p className="text-xs text-[#dabf8f]">{o.phone} • {o.city}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#dabf8f]">
                        {o.items.map((it) => `${it.quantity}x ${it.product_name}`).join(", ")}
                      </td>
                      <td className="px-5 py-3.5">{formatDZD(o.total)}</td>
                      <td className="px-5 py-3.5">
                        <select
                          value={o.status}
                          onChange={(e) => updateOrderStatus(o.id, e.target.value as Order["status"])}
                          className="bg-[#0d0b09] border border-[#d8b36a]/30 rounded-lg px-2.5 py-1 text-xs capitalize"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => deleteOrder(o.id)}
                          className="p-2 rounded-lg hover:bg-[#c64d41]/15 text-[#c64d41]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#17120f] border border-[#d8b36a]/30 rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">
                {editingCat ? "Edit Category" : "New Category"}
              </h2>
              <button onClick={() => setCatModalOpen(false)}>
                <X className="w-5 h-5 text-[#dabf8f]" />
              </button>
            </div>
            <form onSubmit={saveCategory} className="space-y-4">
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">Name</label>
                <input
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="e.g. Jeans, Baskets, Kaftans"
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">Description</label>
                <input
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">
                  Category Photo (Link or Upload)
                </label>
                <div className="flex gap-2">
                  <input
                    value={catForm.image}
                    onChange={(e) => setCatForm({ ...catForm, image: e.target.value })}
                    placeholder="https://... image URL"
                    className="flex-1 bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                  />
                  <label className="px-3 py-2 rounded-xl bg-[#d8b36a]/15 border border-[#d8b36a]/40 text-xs text-[#d8b36a] hover:bg-[#d8b36a]/25 cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        try {
                          const url = await uploadProductImage(file)
                          setCatForm({ ...catForm, image: url })
                          showToast("Category photo uploaded")
                        } catch (err: unknown) {
                          showToast(err instanceof Error ? err.message : "Upload failed")
                        }
                      }}
                    />
                  </label>
                </div>
                {catForm.image && (
                  <img
                    src={catForm.image}
                    alt="Category preview"
                    className="w-20 h-20 rounded-xl object-cover border border-[#d8b36a]/30 mt-2"
                  />
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs uppercase text-[#dabf8f]">
                    Specifications Schema
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCatForm({
                        ...catForm,
                        specifications_schema: [
                          ...catForm.specifications_schema,
                          { name: "", options: [] },
                        ],
                      })
                    }
                    className="text-xs text-[#d8b36a] hover:underline"
                  >
                    + Add Spec Field
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {catForm.specifications_schema.map((spec, idx) => (
                    <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                      <input
                        placeholder="Field (e.g. Waist)"
                        value={spec.name}
                        onChange={(e) => {
                          const next = [...catForm.specifications_schema]
                          next[idx] = { ...next[idx], name: e.target.value }
                          setCatForm({ ...catForm, specifications_schema: next })
                        }}
                        className="col-span-2 bg-[#0d0b09] border border-[#d8b36a]/30 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <input
                        placeholder="Options: 28, 30, 32"
                        value={spec.options.join(", ")}
                        onChange={(e) => {
                          const next = [...catForm.specifications_schema]
                          next[idx] = {
                            ...next[idx],
                            options: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }
                          setCatForm({ ...catForm, specifications_schema: next })
                        }}
                        className="col-span-2 bg-[#0d0b09] border border-[#d8b36a]/30 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = catForm.specifications_schema.filter((_, i) => i !== idx)
                          setCatForm({ ...catForm, specifications_schema: next })
                        }}
                        className="text-[#c64d41] text-xs hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="w-full bg-[#d8b36a] text-[#120e0b] font-semibold py-2.5 rounded-xl hover:bg-[#e5c37d]"
              >
                Save Category
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Product Modal */}
      {prodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#17120f] border border-[#d8b36a]/30 rounded-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">
                {editingProd ? "Edit Product" : "New Product"}
              </h2>
              <button onClick={() => setProdModalOpen(false)}>
                <X className="w-5 h-5 text-[#dabf8f]" />
              </button>
            </div>
            <form onSubmit={saveProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs uppercase text-[#dabf8f] mb-1">Name</label>
                  <input
                    required
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#dabf8f] mb-1">Category</label>
                  <select
                    value={prodForm.category_id}
                    onChange={(e) =>
                      setProdForm({
                        ...prodForm,
                        category_id: Number(e.target.value),
                        specifications: {},
                      })
                    }
                    className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs uppercase text-[#dabf8f] mb-1">Price (DA)</label>
                  <input
                    type="number"
                    step="1"
                    required
                    value={prodForm.price}
                    onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                    className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#dabf8f] mb-1">Stock</label>
                  <input
                    type="number"
                    required
                    value={prodForm.stock}
                    onChange={(e) => setProdForm({ ...prodForm, stock: e.target.value })}
                    className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-[#dabf8f] mb-1">Badge</label>
                  <input
                    placeholder="NEW / SALE"
                    value={prodForm.badge}
                    onChange={(e) => setProdForm({ ...prodForm, badge: e.target.value })}
                    className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs uppercase text-[#dabf8f] mb-1">
                  Description (HTML or Markdown supported)
                </label>
                <textarea
                  rows={4}
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  placeholder="Write product details in plain text, Markdown (**bold**, - list), or HTML (<p>...</p>)"
                  className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl px-3 py-2 text-sm mb-3"
                />
                <label className="block text-xs uppercase text-[#dabf8f]">
                  Product Images (Paste Link or Upload File)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-[#dabf8f] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="https://... image URL"
                      className="w-full bg-[#0d0b09] border border-[#d8b36a]/30 rounded-xl pl-9 pr-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const url = imageUrlInput.trim()
                      if (!url) return
                      const next = [...prodForm.images, url]
                      setProdForm({ ...prodForm, images: next, image: prodForm.image || url })
                      setImageUrlInput("")
                    }}
                    className="px-3 py-2 rounded-xl border border-[#d8b36a]/40 text-xs text-[#d8b36a] hover:bg-[#d8b36a]/10"
                  >
                    Add URL
                  </button>
                  <label className="px-3 py-2 rounded-xl bg-[#d8b36a]/15 border border-[#d8b36a]/40 text-xs text-[#d8b36a] hover:bg-[#d8b36a]/25 cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage ? "Uploading..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || [])
                        if (!files.length) return
                        setUploadingImage(true)
                        try {
                          const urls = await Promise.all(files.map((f) => uploadProductImage(f)))
                          const next = [...prodForm.images, ...urls]
                          setProdForm({
                            ...prodForm,
                            images: next,
                            image: prodForm.image || next[0] || "",
                          })
                          showToast(`${urls.length} image(s) uploaded`)
                        } catch (err: unknown) {
                          showToast(err instanceof Error ? err.message : "Upload failed")
                        } finally {
                          setUploadingImage(false)
                        }
                      }}
                    />
                  </label>
                </div>

                {prodForm.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {prodForm.images.map((imgUrl, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={imgUrl}
                          alt={`Product ${idx + 1}`}
                          className="w-16 h-16 rounded-lg object-cover border border-[#d8b36a]/30"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = prodForm.images.filter((_, i) => i !== idx)
                            setProdForm({
                              ...prodForm,
                              images: next,
                              image: next[0] || "",
                            })
                          }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#c64d41] text-white text-[10px] flex items-center justify-center"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedCategoryObj && selectedCategoryObj.specifications_schema.length > 0 && (
                <div className="p-3 rounded-xl bg-[#0d0b09] border border-[#d8b36a]/20 space-y-3">
                  <span className="text-xs uppercase tracking-wider text-[#d8b36a] block">
                    {selectedCategoryObj.name} Specifications
                  </span>
                  {selectedCategoryObj.specifications_schema.map((spec) => (
                    <div key={spec.name}>
                      <span className="text-xs text-[#dabf8f] block mb-1.5">{spec.name}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {spec.options.map((opt) => {
                          const active = (prodForm.specifications[spec.name] || []).includes(opt)
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => toggleProductSpecOption(spec.name, opt)}
                              className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                                active
                                  ? "bg-[#d8b36a] text-[#120e0b] border-[#d8b36a] font-semibold"
                                  : "border-[#d8b36a]/30 text-[#f7f1e7]/80 hover:border-[#d8b36a]"
                              }`}
                            >
                              {opt}
                            </button>
                          )
                        })}
                      </div>
                      {(prodForm.specifications[spec.name] || []).length > 0 && (
                        <div className="mt-2 space-y-1.5 pl-2 border-l border-[#d8b36a]/25">
                          {(prodForm.specifications[spec.name] || []).map((opt) => {
                            const key = `${spec.name}:${opt}`
                            const val = prodForm.spec_images[key] || prodForm.spec_images[opt] || ""
                            return (
                              <div key={key} className="flex items-center gap-2 text-xs">
                                <span className="text-[#dabf8f] w-20 truncate">{opt} img:</span>
                                <input
                                  value={val}
                                  onChange={(e) =>
                                    setProdForm({
                                      ...prodForm,
                                      spec_images: { ...prodForm.spec_images, [key]: e.target.value },
                                    })
                                  }
                                  placeholder="Optional image URL for this option"
                                  className="flex-1 bg-[#17120f] border border-[#d8b36a]/25 rounded-lg px-2 py-1 text-xs"
                                />
                                <label className="px-2 py-1 rounded-lg bg-[#d8b36a]/15 text-[#d8b36a] cursor-pointer hover:bg-[#d8b36a]/25">
                                  Upload
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0]
                                      if (!f) return
                                      try {
                                        const url = await uploadProductImage(f)
                                        setProdForm((prev) => ({
                                          ...prev,
                                          spec_images: { ...prev.spec_images, [key]: url },
                                        }))
                                        showToast(`Image set for ${opt}`)
                                      } catch {
                                        showToast("Upload failed")
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-[#d8b36a] text-[#120e0b] font-semibold py-2.5 rounded-xl hover:bg-[#e5c37d]"
              >
                Save Product
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
