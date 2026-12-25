import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import { Logo } from "@/components/brand/logo"
import { BagSync } from "@/components/store/bag-sync"

/** Checkout keeps only what helps finish the order. */
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header>
        <div className="wrap flex h-16 items-center justify-between">
          <Link href="/cart" className="flex items-center gap-2 text-sm font-medium hover:underline">
            <ArrowLeft className="size-4" />
            Bag
          </Link>
          <Link href="/">
            <Logo className="text-ink" />
          </Link>
          <span className="w-14" />
        </div>
        <div className="trim" />
      </header>
      <main className="flex-1">{children}</main>
      <BagSync />
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        Ziri · Born under the Algerian moon
      </footer>
    </div>
  )
}
