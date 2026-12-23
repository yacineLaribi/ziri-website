"use client"

import { useState } from "react"
import { ImagePlus, Upload } from "lucide-react"
import { humanize } from "@/lib/format"
import { cn } from "@/lib/utils"
import { FileButton, uploadAll } from "./photos"

interface Props {
  name: string
  values: string[]
  images: string[]
  specImages: Record<string, string>
  onAssign: (value: string, url: string) => void
}

/** Choose which photo customers see when they pick an option. */
export function OptionPhotos({ name, values, images, specImages, onAssign }: Props) {
  const [picking, setPicking] = useState("")
  const current = (value: string) => specImages[`${name}:${value}`] || specImages[value] || ""
  const set = values.filter((v) => current(v)).length

  return (
    <details className="mt-3">
      <summary className="text-[13px] underline underline-offset-4">
        Photo for each {name.toLowerCase()} ({set} of {values.length})
      </summary>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {values.map((value) => (
          <li key={value} className="py-2">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-expanded={picking === value}
                onClick={() => setPicking(picking === value ? "" : value)}
                className="grid h-14 w-11 shrink-0 place-items-center overflow-hidden rounded-sm border border-dashed border-line bg-chalk"
              >
                {current(value) ? (
                  <img src={current(value)} alt="" className="size-full object-cover" />
                ) : (
                  <ImagePlus className="size-4 text-muted" />
                )}
                <span className="sr-only">Choose photo for {value}</span>
              </button>
              <span className="flex-1 text-sm">{humanize(value)}</span>
              {current(value) && (
                <button type="button" onClick={() => onAssign(value, "")} className="text-xs text-muted underline">
                  Clear
                </button>
              )}
              <FileButton
                onFiles={async (files) => {
                  const [url] = await uploadAll(files.slice(0, 1))
                  if (url) onAssign(value, url)
                }}
                className="rounded p-2 hover:bg-sand"
                label={
                  <>
                    <Upload className="size-4" />
                    <span className="sr-only">Upload a photo for {value}</span>
                  </>
                }
              />
            </div>
            {picking === value && (
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
                {images.length === 0 && <p className="text-xs text-muted">Add product photos above, or upload one here.</p>}
                {images.map((image) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => {
                      onAssign(value, image)
                      setPicking("")
                    }}
                    className={cn("h-16 w-13 shrink-0 border-2", current(value) === image ? "border-ink" : "border-transparent")}
                  >
                    <img src={image} alt="Use this photo" className="size-full bg-sand object-cover" />
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}
