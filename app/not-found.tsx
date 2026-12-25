import type { Metadata } from "next"
import Link from "next/link"
import { Mark } from "@/components/brand/logo"
import { button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Page not found" }

export default function NotFound() {
  return (
    <main className="on-night flex min-h-dvh flex-col items-center justify-center bg-night px-6 text-center text-chalk">
      <Mark draw className="h-32 overflow-visible text-gold" />
      <h1 className="display mt-10 max-w-3xl text-5xl sm:text-7xl">This page slipped into the night</h1>
      <p className="mt-4 max-w-md text-moon">The link may be old, or the piece is no longer in the collection.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/products" className={button({ variant: "gold" })}>
          Shop the collection
        </Link>
        <Link href="/" className={button({ variant: "outline-night" })}>
          Go home
        </Link>
      </div>
    </main>
  )
}
