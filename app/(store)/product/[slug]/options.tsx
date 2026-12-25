import { humanize } from "@/lib/format"
import type { Product } from "@/lib/api"
import { variantImage } from "@/lib/product"
import { cn } from "@/lib/utils"

interface Props {
  product: Product
  name: string
  values: string[]
  selected?: string
  missing: boolean
  onSelect: (value: string) => void
}

/** One option group. Options with their own photo show it as the swatch. */
export function OptionGroup({ product, name, values, selected, missing, onSelect }: Props) {
  const swatches = values.some((value) => variantImage(product, name, value))

  return (
    <fieldset id={`option-${name}`} className="scroll-mt-28">
      <legend className="mb-3 text-sm">
        <span className="font-semibold">{name}</span>
        {selected && <span className="text-muted"> · {humanize(selected)}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {values.map((value) => {
          const image = variantImage(product, name, value)
          const active = selected === value
          return (
            <label key={value} title={humanize(value)} className="cursor-pointer">
              <input
                type="radio"
                name={name}
                value={value}
                checked={active}
                onChange={() => onSelect(value)}
                className="peer sr-only"
              />
              {swatches && image ? (
                <span
                  className={cn(
                    "block h-20 w-16 overflow-hidden rounded-xl border-2 p-0.5 transition-colors duration-300 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-deep",
                    active ? "border-ink" : "border-transparent hover:border-line",
                  )}
                >
                  <img src={image} alt={humanize(value)} className="size-full rounded-[9px] bg-sand object-cover transition-transform duration-500 ease-out-soft hover:scale-110" />
                </span>
              ) : (
                <span
                  className={cn(
                    "grid h-12 min-w-16 place-items-center rounded-full border px-5 text-sm font-medium transition-colors duration-300 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-deep",
                    active ? "border-ink bg-ink text-chalk" : "border-line bg-paper hover:border-ink",
                    missing && "border-star",
                  )}
                >
                  {humanize(value)}
                </span>
              )}
            </label>
          )
        })}
      </div>
      {missing && (
        <p role="alert" className="mt-2 text-[13px] text-star">
          Choose a {name.toLowerCase()} to continue.
        </p>
      )}
    </fieldset>
  )
}
