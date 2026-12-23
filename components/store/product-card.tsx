import Link from "next/link"
import { Star } from "@/components/brand/logo"
import type { Product } from "@/lib/api"
import { formatDZD, plural } from "@/lib/format"
import { discountPercent, gallery, swatchSpec } from "@/lib/product"
import { cn } from "@/lib/utils"

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const [cover, second] = gallery(product)
  const discount = discountPercent(product)
  const swatches = swatchSpec(product)
  const colours = swatches ? product.specifications[swatches].length : 0
  const soldOut = product.stock === 0

  return (
    // The admin preview shows this card before the product has an address.
    <Link href={product.slug ? `/product/${product.slug}` : "#"} className={cn("group block", className)}>
      <div className="relative aspect-[4/5] overflow-hidden bg-sand">
        <img
          src={cover}
          alt={product.name}
          loading="lazy"
          className="size-full object-cover transition duration-700 group-hover:scale-[1.03]"
        />
        {second && (
          <img
            src={second}
            alt=""
            loading="lazy"
            className="absolute inset-0 hidden size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 sm:block"
          />
        )}
        {(soldOut || product.badge) && (
          <span className="eyebrow absolute left-0 top-3 flex items-center gap-1.5 bg-chalk py-1.5 pl-3 pr-3.5 text-ink">
            {!soldOut && <Star className="size-2 text-star" />}
            {soldOut ? "Sold out" : product.badge}
          </span>
        )}
        {discount > 0 && !soldOut && (
          <span className="eyebrow absolute bottom-3 right-0 bg-star px-3 py-1.5 text-white">-{discount}%</span>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 className="text-[15px] font-medium">{product.name}</h3>
          <p className="flex gap-2 text-[15px] tabular-nums">
            {discount > 0 && <s className="text-muted">{formatDZD(product.original_price!)}</s>}
            <span className={cn(discount > 0 && "text-star")}>{formatDZD(product.price)}</span>
          </p>
        </div>
        <p className="text-[13px] text-muted">
          {product.category_name}
          {colours > 1 && ` · ${plural(colours, "colour")}`}
        </p>
      </div>
    </Link>
  )
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 lg:grid-cols-3 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] bg-sand" />
          <div className="mt-3 h-4 w-2/3 bg-sand" />
          <div className="mt-2 h-3 w-1/3 bg-sand" />
        </div>
      ))}
    </div>
  )
}
