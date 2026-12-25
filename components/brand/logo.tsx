import { cn } from "@/lib/utils"
import { FOX_PATH, MARK_VIEWBOX, STAR_PATH } from "./paths"

/** The fennec and guiding star. The fox follows `currentColor`; the star stays red. */
export function Mark({ className, title, draw }: { className?: string; title?: string; draw?: boolean }) {
  // Drawn: each outline traces itself, then fills in.
  const trace = (colour: string) =>
    draw ? { pathLength: 1, stroke: colour, strokeWidth: 5, strokeDasharray: 1, className: "animate-draw" } : undefined
  return (
    <svg
      viewBox={MARK_VIEWBOX}
      className={cn("h-8 w-auto", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path fill="currentColor" d={FOX_PATH} {...trace("currentColor")} />
      <path fill="var(--color-star)" d={STAR_PATH} {...trace("var(--color-star)")} />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  // The right margin cancels the trailing letter-space so the word centres optically.
  return <span className={cn("font-mark leading-none tracking-[0.42em] -mr-[0.42em]", className)}>ZIRI</span>
}

export function Logo({ layout = "row", className }: { layout?: "row" | "stacked"; className?: string }) {
  const stacked = layout === "stacked"
  return (
    <span
      className={cn("inline-flex items-center text-gold transition-colors", stacked ? "flex-col gap-4" : "gap-3", className)}
      role="img"
      aria-label="Ziri"
    >
      <Mark className={stacked ? "h-20" : "h-10"} />
      <span aria-hidden="true">
        <Wordmark className={stacked ? "text-3xl" : "text-2xl"} />
      </span>
    </span>
  )
}

/** The four-point star on its own: bullet, divider and loading indicator. */
export function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-3", className)} aria-hidden="true">
      <path fill="currentColor" d="M12 0c1.1 7 5 10.9 12 12-7 1.1-10.9 5-12 12-1.1-7-5-10.9-12-12C7 10.9 10.9 7 12 0Z" />
    </svg>
  )
}

export function Loader({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn("flex min-h-[50vh] flex-col items-center justify-center gap-4", className)}>
      <Star className="size-7 animate-twinkle text-star" />
      <span className="eyebrow opacity-70">{label}</span>
    </div>
  )
}
