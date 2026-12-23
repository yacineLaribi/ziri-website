import type { Product } from "./api"

export const FALLBACK_IMAGE = "/brand/placeholder.svg"

export function gallery(product: Product): string[] {
  if (product.images?.length) return product.images
  return product.image ? [product.image] : [FALLBACK_IMAGE]
}

export function variantImage(product: Product, spec: string, value: string): string | undefined {
  return product.spec_images?.[`${spec}:${value}`] || product.spec_images?.[value]
}

/** The option group that has its own photography, typically the colorway. */
export function swatchSpec(product: Product): string | undefined {
  return Object.entries(product.specifications || {}).find(([name, values]) =>
    values.some((value) => variantImage(product, name, value)),
  )?.[0]
}

export function discountPercent(product: Product): number {
  const was = product.original_price
  return was && was > product.price ? Math.round((1 - product.price / was) * 100) : 0
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL"]

/** Sizes read small to large however staff ticked them. Other options keep their order. */
export function sortOptions(values: string[]): string[] {
  const rank = (value: string) => SIZE_ORDER.indexOf(value.trim().toUpperCase())
  if (values.every((value) => rank(value) >= 0)) return [...values].sort((a, b) => rank(a) - rank(b))
  if (values.every((value) => value.trim() !== "" && !Number.isNaN(Number(value))))
    return [...values].sort((a, b) => Number(a) - Number(b))
  return values
}
