import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const variants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[color,background-color,border-color,scale] duration-300 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary: "bg-ink text-chalk hover:bg-emerald",
        gold: "bg-gold text-night hover:bg-chalk",
        outline: "border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-chalk",
        "outline-night": "border border-chalk/35 text-chalk hover:border-chalk hover:bg-chalk hover:text-night",
        ghost: "text-ink hover:bg-sand",
        danger: "bg-star text-white hover:bg-star/85",
      },
      size: {
        sm: "h-9 px-4 text-[13px]",
        md: "h-11 px-6 text-sm",
        lg: "h-14 px-8 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
)

export function button({ className, ...props }: VariantProps<typeof variants> & { className?: string } = {}) {
  return cn(variants(props), className)
}
