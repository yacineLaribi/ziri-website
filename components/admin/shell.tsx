"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, useEffect, useState, type ReactNode } from "react"
import { ExternalLink, LayoutDashboard, LogOut, Menu, Package, Palette, ShoppingBag, Tags } from "lucide-react"
import { Loader, Logo } from "@/components/brand/logo"
import { LoadError } from "@/components/store/states"
import { Drawer } from "@/components/ui/drawer"
import { adminFetch, getToken, mayLeave, setToken, setUnsaved, SIGNED_OUT_EVENT } from "@/lib/admin"
import { errorMessage } from "@/lib/api"
import { cn } from "@/lib/utils"
import { AdminDataProvider, useAdmin } from "./data"
import { Login } from "./login"

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/brand", label: "Brand kit", icon: Palette },
]

type Session = { state: "checking" } | { state: "out" } | { state: "in"; username: string }

export function AdminShell({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ state: "checking" })
  const [error, setError] = useState("")

  const check = () => {
    setError("")
    if (!getToken()) return setSession({ state: "out" })
    adminFetch<{ authenticated: boolean; username?: string }>("/auth/me/").then(
      (res) => setSession(res.authenticated ? { state: "in", username: res.username! } : { state: "out" }),
      (err) => setError(errorMessage(err)),
    )
  }

  useEffect(() => {
    check()
    const signedOut = () => setSession({ state: "out" })
    window.addEventListener(SIGNED_OUT_EVENT, signedOut)
    return () => window.removeEventListener(SIGNED_OUT_EVENT, signedOut)
  }, [])

  if (error) return <LoadError message={error} retry={check} />
  if (session.state === "checking") return <Loader label="Opening the atelier" className="min-h-dvh" />
  if (session.state === "out") return <Login onSignIn={(username) => setSession({ state: "in", username })} />

  const signOut = () => {
    if (!mayLeave()) return
    setUnsaved(false)
    setToken("")
    setSession({ state: "out" })
  }

  return (
    <AdminDataProvider>
      <Frame username={session.username} signOut={signOut}>
        <Suspense fallback={<Loader />}>{children}</Suspense>
      </Frame>
    </AdminDataProvider>
  )
}

function Frame({ username, signOut, children }: { username: string; signOut: () => void; children: ReactNode }) {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const newOrders = useAdmin().orders.filter((o) => o.status === "pending").length

  useEffect(() => setMenuOpen(false), [pathname])

  const links = (
    <nav aria-label="Admin" className="space-y-1 p-3">
      {nav.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            onClick={(e) => {
              if (!mayLeave()) return e.preventDefault()
              setUnsaved(false)
              setMenuOpen(false)
            }}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
              active ? "bg-night-3 font-semibold text-gold" : "text-moon hover:bg-night-2 hover:text-chalk",
            )}
          >
            <Icon className="size-4" />
            {label}
            {href === "/admin/orders" && newOrders > 0 && (
              <span className="ml-auto rounded-full bg-gold px-2 text-[11px] font-bold leading-5 text-night">
                {newOrders}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )

  const account = (
    <div className="mt-auto border-t border-chalk/10 p-3 text-sm">
      <a href="/" target="_blank" className="flex items-center gap-3 px-3 py-2 text-moon hover:text-chalk">
        <ExternalLink className="size-4" /> View store
      </a>
      <button type="button" onClick={signOut} className="flex w-full items-center gap-3 px-3 py-2 text-moon hover:text-chalk">
        <LogOut className="size-4" /> Sign out
      </button>
      <p className="truncate px-3 pt-2 text-xs text-moon/70">Signed in as {username}</p>
    </div>
  )

  return (
    <div className="min-h-dvh lg:pl-60">
      <aside className="on-night fixed inset-y-0 left-0 hidden w-60 flex-col bg-night lg:flex">
        <div className="px-6 py-6">
          <Logo />
        </div>
        {links}
        {account}
      </aside>

      <header className="on-night sticky top-0 z-30 flex h-14 items-center justify-between bg-night px-3 lg:hidden">
        <button type="button" onClick={() => setMenuOpen(true)} className="grid size-10 place-items-center text-chalk">
          <Menu className="size-5" />
          <span className="sr-only">Menu</span>
        </button>
        <Logo />
        <Link
          href="/admin/orders"
          onClick={(e) => {
            if (!mayLeave()) return e.preventDefault()
            setUnsaved(false)
          }}
          className="relative grid size-10 place-items-center text-chalk"
        >
          <ShoppingBag className="size-5" />
          {newOrders > 0 && (
            <span className="absolute right-0 top-0.5 min-w-[18px] rounded-full bg-gold px-1 text-center text-[10px] font-bold leading-[18px] text-night">
              {newOrders}
            </span>
          )}
          <span className="sr-only">Orders, {newOrders} new</span>
        </Link>
      </header>
      <Drawer open={menuOpen} onOpenChange={setMenuOpen} title="Atelier" side="left">
        <div className="on-night flex flex-1 flex-col bg-night">
          {links}
          {account}
        </div>
      </Drawer>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  )
}
