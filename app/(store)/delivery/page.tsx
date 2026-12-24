import type { Metadata } from "next"
import { RateTable } from "./rate-table"

export const metadata: Metadata = {
  title: "Delivery & payment",
  description: "Home delivery and office pickup prices for all 69 wilayas. Pay in cash when you get your order.",
}

const steps = [
  ["Order", "Choose your pieces and tell us where you are. No account and no card."],
  ["We prepare it", "Your order is packed and handed to delivery. Follow each step on the tracking page."],
  ["Pay in cash", "Pay at your door, or at the courier's office if you chose pickup: the pieces plus delivery."],
]

export default function DeliveryPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-12 sm:px-6 sm:pt-16">
      <h1 className="display text-4xl sm:text-6xl">Delivery &amp; payment</h1>

      <ol className="mt-10 grid gap-6 sm:grid-cols-3">
        {steps.map(([title, body], i) => (
          <li key={title} className="border-t-2 border-ink pt-4">
            <span className="text-sm text-muted">{i + 1}</span>
            <h2 className="mt-1 font-display text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
          </li>
        ))}
      </ol>

      <RateTable />
    </div>
  )
}
