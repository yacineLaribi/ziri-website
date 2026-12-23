import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const variants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary: "bg-ink text-chalk hover:bg-night-3",
        gold: "bg-gold text-night hover:bg-gold-soft",
        outline: "border border-ink/25 text-ink hover:border-ink",
        "outline-night": "border border-chalk/30 text-chalk hover:border-gold hover:text-gold",
        ghost: "text-ink hover:bg-sand",
        danger: "bg-star text-white hover:bg-star/85",
      },
      size: {
        sm: "h-9 px-3.5 text-[13px]",
        md: "h-11 px-5 text-sm",
        lg: "h-13 px-7 text-[13px] uppercase tracking-[0.16em]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
)

export function button({ className, ...props }: VariantProps<typeof variants> & { className?: string } = {}) {
  return cn(variants(props), className)
}
