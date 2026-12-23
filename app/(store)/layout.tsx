import type { ReactNode } from "react"
import { BagDrawer } from "@/components/store/bag"
import { BagSync } from "@/components/store/bag-sync"
import { Footer } from "@/components/store/footer"
import { Header } from "@/components/store/header"
import { ZiriMascot } from "@/components/store/mascot"
import { SearchPanel } from "@/components/store/search"

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only z-50 bg-chalk px-4 py-2 text-sm font-semibold focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <Header />
      <main id="content" className="flex-1">
        {children}
      </main>
      <Footer />
      <BagDrawer />
      <BagSync />
      <SearchPanel />
      <ZiriMascot />
    </div>
  )
}
