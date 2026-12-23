"use client"

import { useState } from "react"
import { Plus, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { button } from "@/components/ui/button"
import { Confirm } from "@/components/ui/confirm"
import { Field, Input, Textarea } from "@/components/ui/field"
import { adminFetch } from "@/lib/admin"
import { Category, errorMessage } from "@/lib/api"
import { plural } from "@/lib/format"
import { ChipInput } from "./chip-input"
import { useAdmin } from "./data"
import { FileButton, uploadAll } from "./photos"
import { Thumb } from "./ui"

let nextKey = 0

export function CategoryEditor({ category, onDone }: { category?: Category; onDone: () => void }) {
  const { refresh } = useAdmin()
  const [values, setValues] = useState({
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    description: category?.description ?? "",
    image: category?.image ?? "",
  })
  const [fields, setFields] = useState(() =>
    (category?.specifications_schema ?? [{ name: "Size", options: ["S", "M", "L", "XL"] }]).map((f) => ({
      ...f,
      key: nextKey++,
    })),
  )
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)
  const update = (patch: Partial<typeof values>) => setValues((v) => ({ ...v, ...patch }))
  const setField = (key: number, patch: { name?: string; options?: string[] }) =>
    setFields((all) => all.map((f) => (f.key === key ? { ...f, ...patch } : f)))

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError("")
    try {
      await adminFetch(category ? `/categories/${category.id}/` : "/categories/", {
        method: category ? "PUT" : "POST",
        body: JSON.stringify({
          ...values,
          specifications_schema: fields.map(({ name, options }) => ({ name, options })),
        }),
      })
      await refresh()
      toast.success(category ? "Category saved" : "Category created")
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    try {
      await adminFetch(`/categories/${category!.id}/`, { method: "DELETE" })
      await refresh()
      toast.success("Category deleted")
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        <Field label="Name" htmlFor="cat-name">
          <Input id="cat-name" required value={values.name} onChange={(e) => update({ name: e.target.value })} />
        </Field>
        <Field
          label="Web address"
          htmlFor="cat-slug"
          optional
          hint={`/products?category=${values.slug || "made-from-the-name"}. Changing it breaks links you already shared.`}
        >
          <Input id="cat-slug" value={values.slug} onChange={(e) => update({ slug: e.target.value })} />
        </Field>
        <Field label="Description" htmlFor="cat-description" optional>
          <Textarea id="cat-description" rows={2} value={values.description} onChange={(e) => update({ description: e.target.value })} />
        </Field>

        <Field label="Cover photo" htmlFor="cat-image" optional>
          <div className="flex gap-2">
            {values.image && <Thumb src={values.image} />}
            <Input id="cat-image" placeholder="Image link" value={values.image} onChange={(e) => update({ image: e.target.value })} />
            <FileButton
              onFiles={async (files) => {
                const [url] = await uploadAll(files.slice(0, 1))
                if (url) update({ image: url })
              }}
              className={button({ variant: "outline", className: "h-12" })}
              label={
                <>
                  <Upload className="size-4" /> Upload
                </>
              }
            />
          </div>
        </Field>

        <fieldset>
          <legend className="text-[13px] font-medium">Options customers choose</legend>
          <p className="mb-3 text-[13px] text-muted">Type a value and press Enter.</p>
          <div className="space-y-3">
            {fields.map((field) => (
              <div key={field.key} className="space-y-2 rounded-md border border-line bg-paper p-3">
                <div className="flex gap-2">
                  <Input
                    aria-label="Option name"
                    placeholder="Size, Waist, Colorway…"
                    value={field.name}
                    onChange={(e) => setField(field.key, { name: e.target.value })}
                    className="h-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setFields((all) => all.filter((f) => f.key !== field.key))}
                    className="grid size-10 shrink-0 place-items-center rounded text-muted hover:bg-sand hover:text-star"
                  >
                    <Trash2 className="size-4" />
                    <span className="sr-only">Remove {field.name || "option"}</span>
                  </button>
                </div>
                <ChipInput
                  id={`values-${field.key}`}
                  label={`Values for ${field.name || "option"}`}
                  placeholder="S, M, L"
                  values={field.options}
                  onChange={(options) => setField(field.key, { options })}
                />
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setFields((all) => [...all, { name: "", options: [], key: nextKey++ }])}
            className={button({ variant: "ghost", size: "sm", className: "mt-2" })}
          >
            <Plus className="size-4" /> Add an option
          </button>
        </fieldset>

        {category &&
          (category.product_count > 0 ? (
            <p className="text-[13px] text-muted">
              To delete this category, first move or delete its {plural(category.product_count, "product")}.
            </p>
          ) : (
            <Confirm
              trigger={
                <button type="button" className="text-[13px] text-star underline underline-offset-4">
                  Delete category
                </button>
              }
              title={`Delete ${category.name}?`}
              description="The category is empty, so no products are affected."
              action="Delete"
              onConfirm={remove}
            />
          ))}
      </div>

      <div className="border-t border-line bg-paper p-4">
        {error && (
          <p role="alert" className="mb-3 text-sm text-star">
            {error}
          </p>
        )}
        <button type="submit" disabled={saving} className={button({ className: "w-full" })}>
          {saving ? "Saving…" : category ? "Save category" : "Create category"}
        </button>
      </div>
    </form>
  )
}
