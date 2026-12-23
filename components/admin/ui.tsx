import type { ComponentProps, ReactNode } from "react"
import { Search } from "lucide-react"
import type { OrderStatus } from "@/lib/api"
import { ORDER_STATUS } from "@/lib/format"
import { FALLBACK_IMAGE } from "@/lib/product"
import { control } from "@/components/ui/field"
import { cn } from "@/lib/utils"

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}

export function Card({ title, action, className, children }: { title?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-lg border border-line bg-paper p-5", className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

const tones: Record<OrderStatus, string> = {
  pending: "bg-gold-soft/70 text-ink",
  processing: "bg-sand text-ink",
  shipped: "bg-night text-chalk",
  completed: "bg-emerald text-white",
  cancelled: "bg-star/10 text-star",
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", tones[status])}>
      <span className="size-1.5 rounded-full bg-current" />
      {ORDER_STATUS[status].label}
    </span>
  )
}

export function SearchInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input type="search" className={cn(control, "h-10 pl-9 text-sm")} {...props} />
    </div>
  )
}

export function Thumb({ src, className }: { src?: string; className?: string }) {
  return <img src={src || FALLBACK_IMAGE} alt="" className={cn("h-12 w-10 shrink-0 rounded-sm bg-sand object-cover", className)} />
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center text-sm text-muted">{children}</p>
}
