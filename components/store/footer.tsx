"use client"

import Link from "next/link"
import { Mark } from "@/components/brand/logo"
import { Reveal } from "@/components/motion"
import { button } from "@/components/ui/button"
import { BRAND } from "@/lib/brand"
import { useCatalog } from "@/lib/store"

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-sm font-semibold">{title}</h2>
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
    <footer className="on-night mt-auto overflow-hidden bg-night text-chalk">
      <div className="wrap grid gap-x-10 gap-y-14 pb-16 pt-20 sm:pt-28 md:grid-cols-3 lg:grid-cols-[2.4fr_1fr_1fr_1fr]">
        <Reveal className="md:col-span-3 lg:col-span-1">
          <h2 className="display max-w-md text-4xl sm:text-5xl">See the next drop first</h2>
          <a
            href={BRAND.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className={button({ variant: "outline-night", size: "lg", className: "mt-8" })}
          >
            Follow {BRAND.instagramHandle}
          </a>
        </Reveal>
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
      <Reveal effect="wipe" className="wrap flex items-end justify-between gap-6 text-gold" aria-hidden="true">
        <span className="font-mark text-[27vw] leading-[0.78] tracking-[0.02em] 2xl:text-[26rem]">ZIRI</span>
        <Mark className="mb-[1vw] h-[19vw] 2xl:h-72" />
      </Reveal>
      <div className="trim mt-8" />
      <div className="wrap flex flex-wrap justify-between gap-3 py-6 pr-20 text-xs text-moon md:pr-28">
        <p>
          © {new Date().getFullYear()} Ziri. {BRAND.tagline}.
        </p>
        <Link href="/admin" className="hover:text-chalk">
          Team sign in
        </Link>
      </div>
    </footer>
  )
}
