"use client"

import Link from "next/link"
import { useState } from "react"
import { Reveal, Tick } from "@/components/motion"
import { button } from "@/components/ui/button"
import type { Product } from "@/lib/api"
import { formatDZD, humanize, plural } from "@/lib/format"
import { cn } from "@/lib/utils"

interface Props {
  product: Product
  /** The option with its own photos, such as "Colorway". */
  spec: string
  variants: { value: string; image: string }[]
}

/** Every colour of one piece side by side, as slices of a single picture. Touching a slice opens it. */
export function ColourStrips({ product, spec, variants }: Props) {
  const [active, setActive] = useState(0)
  const chosen = variants[active].value

  return (
    <article>
      <Reveal className="wrap grid items-end gap-6 pb-8 sm:pb-10 lg:grid-cols-[1fr_auto]">
        <div>
          <h3 className="display text-wrap text-[clamp(2.5rem,6.4vw,6rem)]">{product.name}</h3>
          <p className="mt-4 text-lg text-muted">
            {plural(variants.length, "colour")} · <span className="tabular-nums">{formatDZD(product.price)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:flex-col lg:items-end">
          <p aria-live="polite" className="font-display text-xl font-semibold tracking-tight">
            <Tick>{humanize(chosen)}</Tick>
          </p>
          <Link
            href={`/product/${product.slug}?${new URLSearchParams({ [spec]: chosen })}`}
            className={button({ size: "lg" })}
          >
            Shop this colour
          </Link>
        </div>
      </Reveal>

      <Reveal effect="wipe">
        <ul
          className="flex h-[68svh] min-h-[26rem] touch-pan-y gap-[3px] overflow-hidden lg:h-[74svh]"
          aria-label={`Colours of ${product.name}`}
          // Follows a finger sliding across, not only a tap.
          onPointerMove={(e) => {
            const strip = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-strip]")
            if (strip) setActive(Number(strip.dataset.strip))
          }}
        >
          {variants.map(({ value, image }, i) => (
            <li
              key={value}
              className={cn(
                "min-w-0 basis-0 transition-[flex-grow] duration-700 ease-out-soft",
                i === active ? "grow-[6] lg:grow-[7]" : "grow",
              )}
            >
              <button
                type="button"
                data-strip={i}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                className="relative block size-full overflow-hidden bg-sand -outline-offset-4"
              >
                <img
                  src={image}
                  alt={humanize(value)}
                  loading="lazy"
                  draggable={false}
                  className="absolute left-1/2 top-0 h-full w-full min-w-[54svh] max-w-none -translate-x-1/2 object-cover lg:min-w-[60svh]"
                />
              </button>
            </li>
          ))}
        </ul>
      </Reveal>
    </article>
  )
}
