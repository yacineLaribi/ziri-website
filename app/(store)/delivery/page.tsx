import type { Metadata } from "next"
import { Reveal } from "@/components/motion"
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
    <div className="wrap pb-28 pt-12 sm:pt-16">
      <h1 className="display overflow-hidden pb-[0.14em] text-[clamp(2.6rem,9vw,8rem)]">
        <span className="inline-block animate-line-up">Delivery &amp; payment</span>
      </h1>

      <ol className="mt-12 grid gap-8 sm:grid-cols-3">
        {steps.map(([title, body], i) => (
          <Reveal as="li" key={title} delay={i * 90} className="border-t-2 border-ink pt-5">
            <span className="text-sm text-muted">{i + 1}</span>
            <h2 className="mt-1 font-display font-semibold tracking-tight text-2xl">{title}</h2>
            <p className="mt-2 max-w-sm leading-relaxed text-muted">{body}</p>
          </Reveal>
        ))}
      </ol>

      <RateTable />
    </div>
  )
}
