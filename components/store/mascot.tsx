"use client"

import { usePathname } from "next/navigation"
import { Mascot } from "page-mascot"

/** The fennec keeps visitors company, but stays off the pages where it would cover the buying controls. */
export function ZiriMascot() {
  const pathname = usePathname()
  if (pathname.startsWith("/product/") || pathname === "/cart") return null

  // Small screens have no spare margin, so there it only appears on the browsing pages.
  const browsing = pathname === "/" || pathname === "/products"

  return (
    <div className={`fixed -bottom-2 right-3 z-30 ${browsing ? "" : "hidden md:block"}`}>
      <div className="hidden md:block">
        <Mascot
          directions="/mascots/ziri-mascot-directions.png"
          reactions="/mascots/ziri-mascot-reactions.png"
          size={92}
          label="Ziri the fennec"
        />
      </div>
      <div className="md:hidden">
        <Mascot
          directions="/mascots/ziri-mascot-directions.png"
          reactions="/mascots/ziri-mascot-reactions.png"
          size={58}
          label="Ziri the fennec"
        />
      </div>
    </div>
  )
}
