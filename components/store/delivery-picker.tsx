"use client"

import { Tick } from "@/components/motion"
import { Select } from "@/components/ui/field"
import { formatDZD } from "@/lib/format"
import { setDeliveryType, setWilayaCode, useWilayaChoice } from "@/lib/store"
import { cn } from "@/lib/utils"

export function WilayaOptions({ wilayas }: { wilayas: { code: number; name: string }[] }) {
  return wilayas.map((w) => (
    <option key={w.code} value={w.code}>
      {String(w.code).padStart(2, "0")} · {w.name}
    </option>
  ))
}

/** Home delivery or office pickup, with the price of each in the chosen wilaya. */
export function DeliveryChoice({ name, large }: { name: string; large?: boolean }) {
  const { selected, delivery, deskPrice } = useWilayaChoice()
  const options = [
    { type: "home", label: "Home delivery", hint: "À domicile", price: selected?.price ?? null },
    { type: "desk", label: "Office pickup", hint: "Stop desk / bureau", price: deskPrice },
  ] as const

  return (
    <fieldset className="animate-rise">
      <legend className="sr-only">Delivery type</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(({ type, label, hint, price }) => {
          const unavailable = Boolean(selected) && price === null
          return (
            <label
              key={type}
              className={cn(
                "flex items-start gap-3 rounded-2xl border border-line bg-paper p-4 transition-[border-color,box-shadow] duration-300 has-checked:border-ink has-checked:shadow-[inset_0_0_0_1px_var(--color-ink)] has-focus-visible:ring-2 has-focus-visible:ring-ink",
                price === null ? "text-muted" : "cursor-pointer hover:border-ink/35",
              )}
            >
              <input
                type="radio"
                name={name}
                value={type}
                checked={Boolean(selected) && delivery === type}
                disabled={price === null}
                onChange={() => setDeliveryType(type)}
                className="mt-1 size-3.5 shrink-0 accent-ink outline-none"
              />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block font-semibold">{label}</span>
                <span className="block text-[13px] text-muted">{unavailable ? "Not available here" : hint}</span>
                {price !== null && (
                  <span className={cn("mt-1 block font-display font-semibold tracking-tight tabular-nums", large ? "text-3xl" : "text-lg")}>
                    <Tick>{formatDZD(price)}</Tick>
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** "What does delivery cost where I live?" Answered before checkout. */
export function DeliveryPicker({ id, className, large }: { id: string; className?: string; large?: boolean }) {
  const { code, wilayas, loading } = useWilayaChoice()

  return (
    <div className={cn("space-y-3", className)}>
      <label htmlFor={id} className="sr-only">
        Your wilaya
      </label>
      <Select id={id} value={code} disabled={loading} onChange={(e) => setWilayaCode(e.target.value)}>
        <option value="">{loading ? "Loading wilayas…" : "Choose your wilaya"}</option>
        <WilayaOptions wilayas={wilayas} />
      </Select>
      {code ? (
        <DeliveryChoice name={`${id}-type`} large={large} />
      ) : (
        <p className="text-sm text-muted">Home delivery or office pickup, priced before you order.</p>
      )}
    </div>
  )
}
