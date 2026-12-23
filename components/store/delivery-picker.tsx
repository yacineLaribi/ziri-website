"use client"

import { Select } from "@/components/ui/field"
import { formatDZD } from "@/lib/format"
import { setWilayaCode, useWilayaChoice } from "@/lib/store"
import { cn } from "@/lib/utils"

export function WilayaOptions({ wilayas }: { wilayas: { code: number; name: string }[] }) {
  return wilayas.map((w) => (
    <option key={w.code} value={w.code}>
      {String(w.code).padStart(2, "0")} · {w.name}
    </option>
  ))
}

/** "What does delivery cost where I live?" Answered before checkout. */
export function DeliveryPicker({ id, className, large }: { id: string; className?: string; large?: boolean }) {
  const { code, selected, wilayas, loading } = useWilayaChoice()

  return (
    <div className={cn("space-y-3", className)}>
      <label htmlFor={id} className="sr-only">
        Your wilaya
      </label>
      <Select id={id} value={code} disabled={loading} onChange={(e) => setWilayaCode(e.target.value)}>
        <option value="">{loading ? "Loading wilayas…" : "Choose your wilaya"}</option>
        <WilayaOptions wilayas={wilayas} />
      </Select>
      <p aria-live="polite" className={cn("flex items-baseline justify-between gap-4", large && "pt-2")}>
        <span className="text-sm text-muted">
          {selected ? `Delivery to ${selected.name}` : "One price per wilaya, shown before you order."}
        </span>
        {selected && (
          <strong className={cn("font-display font-normal tabular-nums", large ? "text-4xl" : "text-xl")}>
            {formatDZD(selected.price)}
          </strong>
        )}
      </p>
    </div>
  )
}
