"use client"

import * as Alert from "@radix-ui/react-alert-dialog"
import type { ReactNode } from "react"
import { button } from "./button"

interface ConfirmProps {
  trigger: ReactNode
  title: string
  description: string
  action: string
  onConfirm: () => void
  destructive?: boolean
}

export function Confirm({ trigger, title, description, action, onConfirm, destructive = true }: ConfirmProps) {
  return (
    <Alert.Root>
      <Alert.Trigger asChild>{trigger}</Alert.Trigger>
      <Alert.Portal>
        <Alert.Overlay className="fixed inset-0 z-[60] bg-night/55 data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Alert.Content className="fixed left-1/2 top-1/2 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg bg-paper p-6 shadow-2xl data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          <Alert.Title className="font-display font-semibold tracking-tight text-xl">{title}</Alert.Title>
          <Alert.Description className="mt-2 text-sm leading-relaxed text-muted">{description}</Alert.Description>
          <div className="mt-6 flex justify-end gap-2">
            <Alert.Cancel className={button({ variant: "outline", size: "sm" })}>Keep it</Alert.Cancel>
            <Alert.Action
              onClick={onConfirm}
              className={button({ variant: destructive ? "danger" : "primary", size: "sm" })}
            >
              {action}
            </Alert.Action>
          </div>
        </Alert.Content>
      </Alert.Portal>
    </Alert.Root>
  )
}
