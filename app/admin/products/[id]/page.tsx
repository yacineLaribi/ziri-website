"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { useAdmin } from "@/components/admin/data"
import { ProductForm } from "@/components/admin/product-form"
import { Message } from "@/components/store/states"
import { button } from "@/components/ui/button"

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  const product = useAdmin().products.find((p) => String(p.id) === id)

  if (!product) {
    return (
      <Message title="Product not found" body="It may have been deleted.">
        <Link href="/admin/products" className={button()}>
          Back to products
        </Link>
      </Message>
    )
  }
  return <ProductForm key={product.id} product={product} />
}
