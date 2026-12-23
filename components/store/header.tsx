"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, Search, ShoppingBag } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Drawer } from "@/components/ui/drawer"
import { BRAND } from "@/lib/brand"
import { useCart } from "@/lib/cart"
import { openPanel, useCatalog, usePanel } from "@/lib/store"

const iconButton = "relative grid size-11 place-items-center text-chalk transition-colors hover:text-gold"
const navLink =
  "border-b border-transparent py-1 text-[13px] text-chalk/85 transition-colors hover:border-gold hover:text-chalk aria-[current=page]:border-gold aria-[current=page]:text-chalk"

export function Header() {
  const pathname = usePathname()
  const panel = usePanel()
  const { count } = useCart()
  const categories = useCatalog().data?.categories.filter((c) => c.product_count > 0) ?? []
  const close = () => openPanel(null)

  const links = [
    { href: "/products", label: "Shop all" },
    ...categories.slice(0, 4).map((c) => ({ href: `/products?category=${c.slug}`, label: c.name })),
  ]

  return (
    <>
      <div className="on-night bg-emerald px-4 py-2 text-center text-[12px] tracking-wide text-chalk">
        Cash on delivery across all 69 wilayas
      </div>
      <header className="on-night sticky top-0 z-40 bg-night">
        <div className="wrap flex h-16 items-center justify-between lg:h-[76px]">
          <div className="flex flex-1 items-center lg:hidden">
            <button type="button" className={`${iconButton} -ml-3`} onClick={() => openPanel("menu")}>
              <Menu className="size-5" />
              <span className="sr-only">Menu</span>
            </button>
          </div>

          <Link href="/" className="lg:mr-12">
            <Logo />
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
                <span className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[10px] font-bold leading-[18px] text-night">
                  {count}
                </span>
              )}
              <span className="sr-only">Open bag, {count} items</span>
            </button>
          </div>
        </div>
        <div className="trim" />
      </header>

      <Drawer open={panel === "menu"} onOpenChange={close} title={BRAND.name} side="left">
        <nav aria-label="Menu" className="flex-1 overflow-y-auto px-5 py-4">
          <ul>
            {links.map((link) => (
              <li key={link.href} className="border-b border-line">
                <Link href={link.href} onClick={close} className="block py-4 font-display text-2xl">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-6 space-y-4 text-sm text-muted">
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
