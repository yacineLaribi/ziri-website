import type { Product } from "./api"
import { humanize } from "./format"

const fold = (value: string) =>
  value
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")

/** Every word of the query must appear in the name, category or one of the options. */
export function matchesQuery(product: Product, query: string): boolean {
  const options = Object.values(product.specifications || {}).flat()
  const haystack = fold([product.name, product.category_name, ...options, ...options.map(humanize)].join(" "))
  return fold(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}
