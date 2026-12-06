"use client"

import { useEffect, useState } from "react"

const PHRASES = [
  "Fashion, born under the Algerian moon",
  "Crafted with Algerian heritage",
  "Timeless silhouettes, modern elegance",
]

export function ZiriLoader({ label }: { label?: string }) {
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % PHRASES.length)
    }, 1800)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="min-h-screen ziri-zellij-bg text-[#f7f1e7] flex flex-col items-center justify-center px-6 text-center">
      <div className="relative flex items-center justify-center mb-6">
        <div className="absolute w-24 h-24 rounded-full border border-[#d8b36a]/30 animate-ping" />
        <div className="w-20 h-20 rounded-full bg-[#17120f] border border-[#d8b36a]/40 flex items-center justify-center shadow-[0_0_30px_rgba(216,179,106,0.2)] animate-pulse">
          <img src="/logo.png" alt="Ziri logo" className="h-11 w-auto" />
        </div>
      </div>

      <span className="font-serif text-2xl tracking-[0.25em] text-[#d8b36a]">ZIRI</span>
      <p className="text-xs uppercase tracking-[0.22em] text-[#dabf8f] mt-2 transition-opacity duration-500">
        {label || PHRASES[idx]}
      </p>
    </div>
  )
}

