"use client"

import { button } from "@/components/ui/button"

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="display text-4xl">Something went wrong</h1>
      <p className="mt-3 text-muted">Your bag is safe. Try loading the page again.</p>
      <button type="button" onClick={reset} className={button({ className: "mt-8" })}>
        Try again
      </button>
    </main>
  )
}
