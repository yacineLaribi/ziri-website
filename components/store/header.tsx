"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Menu, Search, ShoppingBag } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Drawer } from "@/components/ui/drawer"
import { BRAND } from "@/lib/brand"
import { useCart } from "@/lib/cart"
import { cn } from "@/lib/utils"
import { openPanel, useCatalog, usePanel } from "@/lib/store"

const iconButton = "relative grid size-11 place-items-center rounded-full transition-colors hover:bg-current/10"
// The underline is the green, red, green trim from the shirt sleeve.
const navLink =
  "relative py-2 text-sm font-medium after:absolute after:inset-x-0 after:bottom-0.5 after:h-[3px] after:origin-left after:scale-x-0 after:bg-[linear-gradient(var(--color-emerald)_0_1px,var(--color-star)_1px_2px,var(--color-emerald)_2px)] after:transition-transform after:duration-500 after:ease-out-soft hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"

/** The bar steps aside while scrolling down and returns on the way up. Over the night hero it is see-through. */
function useBar(pathname: string) {
  const [state, setState] = useState({ hidden: false, overNight: pathname === "/" })

  useEffect(() => {
    let last = window.scrollY
    const update = () => {
      const y = window.scrollY
      const hero = document.querySelector("[data-night-hero]")
      const box = hero?.getBoundingClientRect()
      // The hero turns light early in its scroll; without motion it stays night until it leaves.
      const scrolls = box && box.height > window.innerHeight * 1.5
      const overNight = box
        ? scrolls
          ? -box.top < box.height * 0.04
          : box.bottom > 72
        : pathname === "/" && y < 100 // the menu can be ready before the hero is
      setState((current) => {
        const hidden = Math.abs(y - last) < 6 ? current.hidden : y > last && y > 200
        return hidden === current.hidden && overNight === current.overNight ? current : { hidden, overNight }
      })
      if (Math.abs(y - last) >= 6) last = y
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [pathname])

  return state
}

export function Header() {
  const pathname = usePathname()
  const panel = usePanel()
  const { count } = useCart()
  const categories = useCatalog().data?.categories.filter((c) => c.product_count > 0) ?? []
  const { hidden, overNight } = useBar(pathname)
  const close = () => openPanel(null)

  const links = [
    { href: "/products", label: "Shop all" },
    ...categories.slice(0, 4).map((c) => ({ href: `/products?category=${c.slug}`, label: c.name })),
  ]

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 transition-[translate,background-color,color] duration-500 ease-out-soft focus-within:translate-y-0",
          overNight ? "on-night text-chalk" : "bg-chalk/85 text-ink backdrop-blur-xl",
          hidden && !panel && "-translate-y-full",
        )}
      >
        <div className="wrap flex h-[72px] items-center justify-between">
          <div className="flex flex-1 items-center lg:hidden">
            <button type="button" className={`${iconButton} -ml-3`} onClick={() => openPanel("menu")}>
              <Menu className="size-5" />
              <span className="sr-only">Menu</span>
            </button>
          </div>

          <Link href="/" className="lg:mr-12">
            <Logo className={overNight ? undefined : "text-ink"} />
          </Link>

          <nav aria-label="Shop" className="hidden flex-1 gap-8 lg:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={navLink}
                aria-current={pathname === link.href ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-1 items-center justify-end lg:flex-none">
            <Link href="/track" className={`${navLink} mr-4 hidden lg:block`}>
              Track order
            </Link>
            <button type="button" className={iconButton} onClick={() => openPanel("search")}>
              <Search className="size-5" />
              <span className="sr-only">Search</span>
            </button>
            <button type="button" className={`${iconButton} -mr-3`} onClick={() => openPanel("bag")}>
              <ShoppingBag className="size-5" />
              {count > 0 && (
                <span
                  key={count}
                  className="absolute right-0.5 top-0.5 grid min-w-[18px] animate-pop place-items-center rounded-full bg-star px-1 text-[10px] font-bold leading-[18px] text-white"
                >
                  {count}
                </span>
              )}
              <span className="sr-only">Open bag, {count} items</span>
            </button>
          </div>
        </div>
      </header>

      <Drawer
        open={panel === "menu"}
        onOpenChange={close}
        title={BRAND.name}
        side="left"
        className="on-night w-full max-w-md bg-night text-chalk"
      >
        <nav aria-label="Menu" className="flex flex-1 flex-col justify-between gap-10 overflow-y-auto px-5 py-8">
          <ul>
            {links.map((link, i) => (
              <li key={link.href} className="overflow-hidden">
                <Link
                  href={link.href}
                  onClick={close}
                  className="display block animate-line-up py-2 text-5xl hover:text-gold"
                  style={{ animationDelay: `${120 + i * 70}ms` }}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="animate-rise space-y-4 text-moon" style={{ animationDelay: "350ms" }}>
            <li>
              <Link href="/track" onClick={close}>
                Track your order
              </Link>
            </li>
            <li>
              <Link href="/delivery" onClick={close}>
                Delivery &amp; payment
              </Link>
            </li>
            <li>
              <a href={BRAND.instagramUrl} target="_blank" rel="noreferrer">
                Instagram
              </a>
            </li>
          </ul>
        </nav>
      </Drawer>
    </>
  )
}
