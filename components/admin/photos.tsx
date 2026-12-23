"use client"

import { useState } from "react"
import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react"
import { toast } from "sonner"
import { button } from "@/components/ui/button"
import { Input } from "@/components/ui/field"
import { uploadImage } from "@/lib/admin"
import { errorMessage } from "@/lib/api"
import { cn } from "@/lib/utils"

/** Upload several files; report the ones that fail and keep the ones that worked. */
export async function uploadAll(files: File[]): Promise<string[]> {
  const results = await Promise.allSettled(files.map(uploadImage))
  results.forEach((result, i) => {
    if (result.status === "rejected") toast.error(`${files[i].name}: ${errorMessage(result.reason)}`)
  })
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
}

export function FileButton({
  label,
  multiple,
  onFiles,
  className,
}: {
  label: React.ReactNode
  multiple?: boolean
  onFiles: (files: File[]) => void
  className?: string
}) {
  return (
    <label className={cn("cursor-pointer focus-within:ring-2 focus-within:ring-gold-deep", className)}>
      {label}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = "" // allow choosing the same file again
          if (files.length) onFiles(files)
        }}
      />
    </label>
  )
}

export function Photos({ images, onChange }: { images: string[]; onChange: (update: (current: string[]) => string[]) => void }) {
  const [url, setUrl] = useState("")
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)

  const upload = async (files: File[]) => {
    setUploading(true)
    const urls = await uploadAll(files)
    onChange((current) => [...current, ...urls])
    setUploading(false)
  }
  const move = (from: number, to: number) =>
    onChange((current) => {
      const next = [...current]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    })
  const addUrl = () => {
    const value = url.trim()
    if (value) onChange((current) => (current.includes(value) ? current : [...current, value]))
    setUrl("")
  }
  const tool = "grid size-7 place-items-center rounded bg-paper/95 shadow disabled:opacity-30"

  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {images.map((image, i) => (
          <li key={image} className="group relative aspect-[4/5] overflow-hidden rounded-md bg-sand">
            <img src={image} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            {i === 0 && (
              <span className="eyebrow absolute left-1.5 top-1.5 rounded bg-night px-1.5 py-1 text-[9px] text-gold">Cover</span>
            )}
            <button type="button" onClick={() => onChange((c) => c.filter((u) => u !== image))} className={cn(tool, "absolute right-1.5 top-1.5")}>
              <X className="size-3.5" />
              <span className="sr-only">Remove photo {i + 1}</span>
            </button>
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between">
              <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} className={tool}>
                <ArrowLeft className="size-3.5" />
                <span className="sr-only">Move photo {i + 1} earlier</span>
              </button>
              <button type="button" disabled={i === images.length - 1} onClick={() => move(i, i + 1)} className={tool}>
                <ArrowRight className="size-3.5" />
                <span className="sr-only">Move photo {i + 1} later</span>
              </button>
            </div>
          </li>
        ))}
        <li
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"))
            if (files.length) upload(files)
          }}
        >
          <FileButton
            multiple
            onFiles={upload}
            className={cn(
              "flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-md border border-dashed p-3 text-center text-xs text-muted hover:border-ink",
              dragging ? "border-ink bg-sand" : "border-line",
            )}
            label={
              <>
                <ImagePlus className="size-5" />
                {uploading ? "Uploading…" : "Drop photos or browse"}
              </>
            }
          />
        </li>
      </ul>
      <div className="flex gap-2">
        <Input
          aria-label="Photo link"
          type="url"
          placeholder="Or paste an image link"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              addUrl()
            }
          }}
          className="h-10 text-sm"
        />
        <button type="button" onClick={addUrl} disabled={!url.trim()} className={button({ variant: "outline", size: "sm", className: "h-10" })}>
          Add
        </button>
      </div>
    </div>
  )
}
