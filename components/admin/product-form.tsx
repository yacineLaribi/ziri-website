"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { ArrowLeft, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { ProductCard } from "@/components/store/product-card"
import { button } from "@/components/ui/button"
import { Confirm } from "@/components/ui/confirm"
import { Field, Input, Select, Textarea } from "@/components/ui/field"
import { adminFetch, mayLeave, setUnsaved } from "@/lib/admin"
import { errorMessage, Product } from "@/lib/api"
import { humanize } from "@/lib/format"
import { gallery, sortOptions } from "@/lib/product"
import { cn } from "@/lib/utils"
import { useAdmin } from "./data"
import { OptionPhotos } from "./option-photos"
import { Photos } from "./photos"
import { Card } from "./ui"

function toValues(product: Product | undefined, categoryId: number) {
  return {
    name: product?.name ?? "",
    category_id: product?.category_id ?? categoryId,
    price: product ? String(product.price) : "",
    original_price: product?.original_price ? String(product.original_price) : "",
    stock: product ? String(product.stock) : "10",
    badge: product?.badge ?? "NEW",
    description: product?.description ?? "",
    is_featured: product?.is_featured ?? false,
    images: product && (product.images.length || product.image) ? gallery(product) : [],
    specifications: product?.specifications ?? {},
    spec_images: product?.spec_images ?? {},
  }
}

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter()
  const { categories, refresh } = useAdmin()
  const [initial] = useState(() => toValues(product, categories[0]?.id ?? 0))
  const [values, setValues] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const dirty = JSON.stringify(values) !== JSON.stringify(initial)
  const category = categories.find((c) => c.id === values.category_id)

  useEffect(() => {
    setUnsaved(dirty)
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])
  useEffect(() => () => setUnsaved(false), [])

  const update = (patch: Partial<typeof values>) => setValues((current) => ({ ...current, ...patch }))

  // Option groups come from the category; values the product already has are never dropped.
  const schema = category?.specifications_schema ?? []
  const names = [...new Set([...schema.map((s) => s.name), ...Object.keys(values.specifications)])]
  const groups = names.map((name) => ({
    name,
    options: sortOptions([
      ...new Set([...(schema.find((s) => s.name === name)?.options ?? []), ...(values.specifications[name] ?? [])]),
    ]),
    selected: values.specifications[name] ?? [],
  }))

  const setSelected = (name: string, selected: string[]) =>
    update({ specifications: { ...values.specifications, [name]: selected } })

  const assignPhoto = (name: string, value: string, url: string) =>
    setValues((current) => {
      const spec_images = { ...current.spec_images }
      delete spec_images[value] // older entries were keyed by value alone
      if (url) spec_images[`${name}:${value}`] = url
      else delete spec_images[`${name}:${value}`]
      return { ...current, spec_images }
    })

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    try {
      await adminFetch(product ? `/products/${product.id}/` : "/products/", {
        method: product ? "PUT" : "POST",
        body: JSON.stringify({
          ...values,
          price: values.price,
          original_price: values.original_price || null,
          stock: Number(values.stock),
        }),
      })
      setUnsaved(false)
      await refresh()
      toast.success(product ? "Changes saved" : `${values.name} is now in the store`)
      router.push("/admin/products")
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    try {
      await adminFetch(`/products/${product!.id}/`, { method: "DELETE" })
      setUnsaved(false)
      router.push("/admin/products")
      await refresh()
      toast.success("Product deleted")
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const preview: Product = {
    ...(product ?? ({ id: 0, slug: "", sold: 0, created_at: "", category_specs_schema: [] } as unknown as Product)),
    category_id: values.category_id,
    category_name: category?.name ?? "",
    category_slug: category?.slug ?? "",
    name: values.name || "Product name",
    price: Number(values.price) || 0,
    original_price: Number(values.original_price) || null,
    stock: Number(values.stock) || 0,
    badge: values.badge,
    image: values.images[0] ?? "",
    images: values.images,
    specifications: values.specifications,
    spec_images: values.spec_images,
  }

  const back = (
    <Link
      href="/admin/products"
      onClick={(e) => {
        if (!mayLeave()) e.preventDefault()
      }}
      className="mb-4 inline-flex items-center gap-2 text-sm text-muted hover:text-ink"
    >
      <ArrowLeft className="size-4" /> Products
    </Link>
  )

  if (!categories.length) {
    return (
      <>
        {back}
        <Card title="Create a category first">
          <p className="mb-4 text-sm text-muted">Every product belongs to a category, which decides its options.</p>
          <Link href="/admin/categories" className={button({ size: "sm" })}>
            Go to categories
          </Link>
        </Card>
      </>
    )
  }

  return (
    <form onSubmit={save}>
      {back}
      <h1 className="display mb-6 text-3xl sm:text-4xl">{product ? product.name : "New product"}</h1>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4">
          <Card title="Basics">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="name">
                <Input id="name" required value={values.name} onChange={(e) => update({ name: e.target.value })} />
              </Field>
              <Field label="Category" htmlFor="category">
                <Select
                  id="category"
                  value={values.category_id}
                  onChange={(e) => update({ category_id: Number(e.target.value), specifications: {}, spec_images: {} })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Description"
                htmlFor="description"
                optional
                className="sm:col-span-2"
                hint="Use **bold**, and start a line with - for a list. Mention fabric, fit and care."
              >
                <Textarea id="description" rows={5} value={values.description} onChange={(e) => update({ description: e.target.value })} />
              </Field>
            </div>
          </Card>

          <Card title="Photos">
            <Photos images={values.images} onChange={(change) => setValues((c) => ({ ...c, images: change(c.images) }))} />
          </Card>

          <Card title="Options">
            {groups.length === 0 ? (
              <p className="text-sm text-muted">
                {category?.name} has no options yet.{" "}
                <Link href="/admin/categories" className="underline">
                  Add them to the category.
                </Link>
              </p>
            ) : (
              <div className="space-y-6">
                {groups.map((group) => (
                  <fieldset key={group.name}>
                    <legend className="mb-2 flex w-full items-center justify-between text-sm font-medium">
                      {group.name}
                      <button
                        type="button"
                        onClick={() => setSelected(group.name, group.selected.length === group.options.length ? [] : group.options)}
                        className="text-xs font-normal text-muted underline"
                      >
                        {group.selected.length === group.options.length ? "Clear all" : "Select all"}
                      </button>
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {group.options.map((option) => {
                        const on = group.selected.includes(option)
                        return (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              setSelected(
                                group.name,
                                on ? group.selected.filter((o) => o !== option) : [...group.selected, option],
                              )
                            }
                            className={cn(
                              "h-9 min-w-11 rounded-[3px] border px-3 text-sm",
                              on ? "border-ink bg-ink text-chalk" : "border-line hover:border-ink",
                            )}
                          >
                            {humanize(option)}
                          </button>
                        )
                      })}
                    </div>
                    {group.selected.length > 0 && (
                      <OptionPhotos
                        name={group.name}
                        values={group.selected}
                        images={values.images}
                        specImages={values.spec_images}
                        onAssign={(value, url) => assignPhoto(group.name, value, url)}
                      />
                    )}
                  </fieldset>
                ))}
              </div>
            )}
          </Card>

          <Card title="Price and stock">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price (DA)" htmlFor="price">
                <Input id="price" type="number" min="1" required value={values.price} onChange={(e) => update({ price: e.target.value })} />
              </Field>
              <Field label="Was (DA)" htmlFor="was" optional hint="Shows a discount.">
                <Input id="was" type="number" min="1" value={values.original_price} onChange={(e) => update({ original_price: e.target.value })} />
              </Field>
              <Field label="In stock" htmlFor="stock">
                <Input id="stock" type="number" min="0" step="1" required value={values.stock} onChange={(e) => update({ stock: e.target.value })} />
              </Field>
            </div>
          </Card>

          {product && (
            <Confirm
              trigger={
                <button type="button" className={button({ variant: "ghost", size: "sm", className: "text-star" })}>
                  <Trash2 className="size-4" /> Delete product
                </button>
              }
              title={`Delete ${product.name}?`}
              description="It leaves the store for good. Past orders keep their record of it."
              action="Delete"
              onConfirm={remove}
            />
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          <Card title="In the store">
            <label className="flex items-center justify-between gap-3 text-sm">
              Feature on the home page
              <input
                type="checkbox"
                checked={values.is_featured}
                onChange={(e) => update({ is_featured: e.target.checked })}
                className="size-4 accent-ink"
              />
            </label>
            <Field label="Badge" htmlFor="badge" optional className="mt-4">
              <Input id="badge" maxLength={30} placeholder="NEW, LIMITED…" value={values.badge} onChange={(e) => update({ badge: e.target.value })} />
            </Field>
          </Card>
          <Card title="Preview" className="hidden lg:block">
            <div inert>
              <ProductCard product={preview} />
            </div>
          </Card>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-end gap-3 border-t border-line bg-chalk/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <p role="alert" className={cn("mr-auto text-sm", error ? "text-star" : "text-muted")}>
          {error || (dirty ? "Unsaved changes" : "")}
        </p>
        <button type="submit" disabled={saving || (Boolean(product) && !dirty)} className={button()}>
          {saving ? "Saving…" : product ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  )
}
