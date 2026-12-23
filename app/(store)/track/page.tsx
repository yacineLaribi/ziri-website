import type { Metadata } from "next"
import { Suspense } from "react"
import { Loader } from "@/components/brand/logo"
import { Tracker } from "./tracker"

export const metadata: Metadata = {
  title: "Track your order",
  description: "Follow your Ziri order with its number and your phone.",
}

export default function TrackPage() {
  return (
    <Suspense fallback={<Loader />}>
      <Tracker />
    </Suspense>
  )
}
