import { Minus, Plus } from "lucide-react"

interface Props {
  value: number
  max: number
  label: string
  onChange: (value: number) => void
}

export function Quantity({ value, max, label, onChange }: Props) {
  const step = "grid size-10 place-items-center rounded-full transition-colors hover:bg-sand disabled:opacity-30"
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-paper">
      <button type="button" className={step} disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus className="size-3.5" />
        <span className="sr-only">Decrease quantity of {label}</span>
      </button>
      <span className="w-7 text-center text-sm font-medium tabular-nums" aria-live="polite">
        <span key={value} className="inline-block animate-tick">
          {value}
        </span>
      </span>
      <button type="button" className={step} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus className="size-3.5" />
        <span className="sr-only">Increase quantity of {label}</span>
      </button>
    </div>
  )
}
