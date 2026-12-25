"use client"

import { useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface Props {
  images: string[]
  active: string
  onChange: (image: string) => void
  alt: string
}

export function Gallery({ images, active, onChange, alt }: Props) {
  // The photo being replaced stays underneath while the new one wipes in.
  const [shown, setShown] = useState({ current: active, previous: "" })
  if (shown.current !== active) setShown({ current: active, previous: shown.current })
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null)
  const touchStart = useRef<number | null>(null)
  const index = Math.max(0, images.indexOf(active))
  const step = (delta: number) => {
    setZoom(null)
    onChange(images[(index + delta + images.length) % images.length])
  }
  const position = (e: React.PointerEvent | React.MouseEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 }
  }
  const arrow =
    "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-paper/90 text-ink transition duration-300 hover:bg-ink hover:text-chalk"

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row">
      {images.length > 1 && (
        <ul className="no-scrollbar flex gap-2 overflow-x-auto lg:max-h-[min(46rem,calc(100dvh-9rem))] lg:w-[72px] lg:shrink-0 lg:flex-col lg:overflow-y-auto">
          {images.map((image, i) => (
            <li key={image} className="shrink-0">
              <button
                type="button"
                onClick={() => onChange(image)}
                aria-current={image === active}
                className={cn(
                  "block h-20 w-16 border bg-sand lg:h-[90px] lg:w-[72px]",
                  // Never dimmed: customers judge the fabric colour from these.
                  image === active ? "border-ink" : "border-transparent hover:border-muted",
                )}
              >
                <img src={image} alt={`Photo ${i + 1}`} loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative flex-1 overflow-hidden bg-sand">
        <div
          className={cn("aspect-[4/5] touch-pan-y", zoom ? "cursor-zoom-out" : "lg:cursor-zoom-in")}
          onClick={(e) => {
            if (window.matchMedia("(pointer: fine)").matches) setZoom(zoom ? null : position(e))
          }}
          onPointerMove={(e) => zoom && setZoom(position(e))}
          onMouseLeave={() => setZoom(null)}
          onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const start = touchStart.current
            const distance = start === null ? 0 : e.changedTouches[0].clientX - start
            if (images.length > 1 && Math.abs(distance) > 40) step(distance < 0 ? 1 : -1)
          }}
        >
          {shown.previous && (
            <img src={shown.previous} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
          )}
          <img
            key={active}
            src={active}
            alt={alt}
            draggable={false}
            className={cn(
              "relative size-full object-cover transition-transform duration-200",
              shown.previous && "animate-wipe",
            )}
            style={zoom ? { transform: "scale(2.2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        </div>
        {images.length > 1 && !zoom && (
          <>
            <button type="button" onClick={() => step(-1)} className={cn(arrow, "left-3")}>
              <ChevronLeft className="size-5" />
              <span className="sr-only">Previous photo</span>
            </button>
            <button type="button" onClick={() => step(1)} className={cn(arrow, "right-3")}>
              <ChevronRight className="size-5" />
              <span className="sr-only">Next photo</span>
            </button>
          </>
        )}
      </div>
    </div>
  )
}
