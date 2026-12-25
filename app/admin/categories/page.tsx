"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { CategoryEditor } from "@/components/admin/category-editor"
import { useAdmin } from "@/components/admin/data"
import { Empty, PageHeader } from "@/components/admin/ui"
import { button } from "@/components/ui/button"
import { Drawer } from "@/components/ui/drawer"
import type { Category } from "@/lib/api"
import { humanize, plural } from "@/lib/format"
import { FALLBACK_IMAGE } from "@/lib/product"

export default function CategoriesPage() {
  const { categories } = useAdmin()
  const [editing, setEditing] = useState<Category | "new" | null>(null)
  const close = () => setEditing(null)

  return (
    <>
      <PageHeader title="Categories" description="How the store is organised, and which options each piece offers.">
        <button type="button" onClick={() => setEditing("new")} className={button({ size: "sm" })}>
          <Plus className="size-4" /> New category
        </button>
      </PageHeader>

      {categories.length === 0 ? (
        <Empty>Create a category to start adding products.</Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li key={category.id}>
              <button
                type="button"
                onClick={() => setEditing(category)}
                className="flex size-full flex-col overflow-hidden rounded-lg border border-line bg-paper text-left hover:border-ink"
              >
                <img src={category.image || FALLBACK_IMAGE} alt="" className="h-36 w-full bg-sand object-cover" />
                <span className="block p-4">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-display font-semibold tracking-tight text-xl">{category.name}</span>
                    <span className="text-xs text-muted">{plural(category.product_count, "product")}</span>
                  </span>
                  {category.specifications_schema.map((field) => (
                    <span key={field.name} className="mt-2 block text-xs text-muted">
                      <strong className="text-ink">{field.name}:</strong> {field.options.map(humanize).join(", ")}
                    </span>
                  ))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Drawer
        open={editing !== null}
        onOpenChange={close}
        title={editing === "new" ? "New category" : "Edit category"}
      >
        {editing !== null && <CategoryEditor category={editing === "new" ? undefined : editing} onDone={close} />}
      </Drawer>
    </>
  )
}
