import type { Metadata } from "next"
import { API_BASE, Product } from "@/lib/api"
import { formatDZD } from "@/lib/format"
import { ProductView } from "./product-view"

type Props = { params: Promise<{ slug: string }> }

/** Gives links shared on Instagram or WhatsApp the product's own name, price and photo. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  try {
    const res = await fetch(`${API_BASE}/products/${encodeURIComponent(slug)}/`, {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 60 },
    })
    if (!res.ok) throw new Error(String(res.status))
    const { product } = (await res.json()) as { product: Product }
    const title = product.name
    const description = `${product.name}, ${formatDZD(product.price)}. Cash on delivery across Algeria.`
    return {
      title,
      description,
      openGraph: { title, description, images: product.image ? [product.image] : undefined },
    }
  } catch {
    return { title: "The collection" }
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  // Keyed so that moving between products resets the chosen options.
  return <ProductView key={slug} slug={slug} />
}
