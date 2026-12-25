import type { ReactNode } from "react"
import { Star } from "@/components/brand/logo"
import { button } from "@/components/ui/button"

/** Empty, error and not-found panels share one voice. */
export function Message({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <Star className="size-7 animate-twinkle text-star" />
      <h2 className="display mt-6 text-4xl sm:text-5xl">{title}</h2>
      {body && <p className="mt-3 max-w-md text-muted">{body}</p>}
      {children && <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  )
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <Message title="This didn't load" body={message}>
      <button type="button" onClick={retry} className={button()}>
        Try again
      </button>
    </Message>
  )
}
