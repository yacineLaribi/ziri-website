"use client"

import Link from "next/link"
import { Logo } from "@/components/brand/logo"
import { BRAND } from "@/lib/brand"
import { useCatalog } from "@/lib/store"

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="eyebrow text-gold">{title}</h2>
      <ul className="mt-5 space-y-3 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            {link.href.startsWith("http") ? (
              <a href={link.href} target="_blank" rel="noreferrer" className="text-moon hover:text-chalk">
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="text-moon hover:text-chalk">
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Footer() {
  const categories = useCatalog().data?.categories.filter((c) => c.product_count > 0) ?? []

  return (
    <footer className="on-night zellij mt-auto bg-night text-chalk">
      <div className="band-night" />
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo layout="stacked" className="items-start" />
          <p className="mt-6 font-display text-xl">{BRAND.tagline}</p>
          <p lang="ar" dir="rtl" className="mt-1 text-left font-arabic text-2xl text-gold">
            {BRAND.arabic}
          </p>
        </div>
        <Column
          title="Shop"
          links={[
            { href: "/products", label: "All pieces" },
            ...categories.map((c) => ({ href: `/products?category=${c.slug}`, label: c.name })),
          ]}
        />
        <Column
          title="Orders"
          links={[
            { href: "/track", label: "Track your order" },
            { href: "/delivery", label: "Delivery & payment" },
            { href: "/cart", label: "Your bag" },
          ]}
        />
        <Column title="Follow" links={[{ href: BRAND.instagramUrl, label: "Instagram" }]} />
      </div>
      <div className="wrap flex flex-wrap justify-between gap-3 border-t border-chalk/10 py-6 pr-20 text-xs text-moon md:pr-28">
        <p>© {new Date().getFullYear()} Ziri. Algeria.</p>
        <Link href="/admin" className="hover:text-chalk">
          Team sign in
        </Link>
      </div>
    </footer>
  )
}
