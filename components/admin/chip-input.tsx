"use client"

import { useState } from "react"
import { X } from "lucide-react"

interface Props {
  id: string
  label: string
  values: string[]
  onChange: (values: string[]) => void
  placeholder?: string
}

/** Type a value and press Enter or comma. Pasting "28, 30, 32" adds all three. */
export function ChipInput({ id, label, values, onChange, placeholder }: Props) {
  const [draft, setDraft] = useState("")
  const add = (raw: string) => {
    const next = raw
      .split(",")
      .map((v) => v.trim())
      .filter((v) => v && !values.includes(v))
    if (next.length) onChange([...values, ...new Set(next)])
    setDraft("")
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-[3px] border border-line bg-paper p-1.5 focus-within:border-ink focus-within:ring-1 focus-within:ring-ink">
      {values.map((value) => (
        <span key={value} className="flex items-center gap-1 rounded bg-sand py-1 pl-2.5 pr-1 text-sm">
          {value}
          <button type="button" onClick={() => onChange(values.filter((v) => v !== value))} className="rounded p-0.5 hover:bg-line">
            <X className="size-3" />
            <span className="sr-only">Remove {value}</span>
          </button>
        </span>
      ))}
      <input
        id={id}
        aria-label={label}
        value={draft}
        placeholder={values.length ? "" : placeholder}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setDraft(e.target.value))}
        onBlur={() => add(draft)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            add(draft)
          } else if (e.key === "Backspace" && !draft && values.length) {
            onChange(values.slice(0, -1))
          }
        }}
        className="h-8 min-w-24 flex-1 bg-transparent px-1.5 text-sm outline-none"
      />
    </div>
  )
}
