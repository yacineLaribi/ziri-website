import type { Metadata } from "next"
import { Suspense } from "react"
import { Loader } from "@/components/brand/logo"
import { Collection } from "./collection"

export const metadata: Metadata = {
  title: "The collection",
  description: "Shop every Ziri piece. Cash on delivery across all 69 wilayas.",
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<Loader />}>
      <Collection />
    </Suspense>
  )
}
