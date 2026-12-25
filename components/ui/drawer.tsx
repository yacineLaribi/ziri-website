"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

const sides = {
  right:
    "inset-y-0 right-0 w-full max-w-md data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
  left: "inset-y-0 left-0 w-[86%] max-w-sm data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
  top: "inset-x-0 top-0 max-h-[90dvh] data-[state=open]:slide-in-from-top data-[state=closed]:slide-out-to-top",
}

interface DrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  side?: keyof typeof sides
  className?: string
  children: ReactNode
}

/** Accessible slide-over panel: traps focus, closes on Escape and restores focus. */
export function Drawer({ open, onOpenChange, title, side = "right", className, children }: DrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-night/60 backdrop-blur-sm data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "fixed z-50 flex flex-col bg-chalk text-ink shadow-2xl ease-out-soft data-[state=closed]:duration-300 data-[state=open]:duration-500 data-[state=closed]:animate-out data-[state=open]:animate-in",
            sides[side],
            className,
          )}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-current/10 px-5">
            <Dialog.Title className="font-display font-semibold tracking-tight text-xl">{title}</Dialog.Title>
            <Dialog.Close className="-mr-2 grid size-10 place-items-center rounded-full transition hover:rotate-90 hover:bg-current/10">
              <X className="size-5" />
              <span className="sr-only">Close</span>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
