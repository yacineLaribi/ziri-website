"use client"

import { type ComponentPropsWithoutRef, type CSSProperties, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react"

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** True only while server-rendered HTML is being taken over by React. */
const useHydrating = () =>
  useSyncExternalStore(
    () => () => {},
    () => false,
    () => true,
  )

interface RevealProps extends ComponentPropsWithoutRef<"div"> {
  as?: "div" | "li" | "section" | "article"
  /** Milliseconds, for staggering siblings. */
  delay?: number
  effect?: "rise" | "wipe"
}

/** Animates its content in the first time it scrolls into view. */
export function Reveal({ as = "div", delay = 0, effect = "rise", style, ...props }: RevealProps) {
  const Tag = as as "div"
  const ref = useRef<HTMLDivElement>(null)
  const hydrating = useRef(useHydrating()).current

  useLayoutEffect(() => {
    const node = ref.current
    if (!node || node.dataset.reveal || prefersStill()) return
    // Already painted by the server and on screen: hiding it now would make it flash.
    if (hydrating && node.getBoundingClientRect().top < window.innerHeight) return
    node.dataset.reveal = "wait"
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Also show it if the visitor jumped past it.
        if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return
        node.dataset.reveal = "in"
        observer.disconnect()
      },
      { rootMargin: "0px 0px -8% 0px" },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      delete node.dataset.reveal
    }
  }, [hydrating])

  return <Tag ref={ref} data-effect={effect} style={{ "--delay": `${delay}ms`, ...style } as CSSProperties} {...props} />
}

/**
 * Keeps the CSS variable --p on the element in step with scrolling, from 0 to 1.
 * "through": while a section taller than the screen scrolls past.
 * "across": from entering at the bottom of the screen until leaving at the top.
 */
export function useProgress<T extends HTMLElement>(mode: "through" | "across" = "through") {
  const ref = useRef<T>(null)

  useEffect(() => {
    const node = ref.current
    if (!node || prefersStill()) return
    let frame = 0
    const update = () => {
      frame = 0
      const { top, height } = node.getBoundingClientRect()
      const view = window.innerHeight
      const p = mode === "through" ? -top / Math.max(1, height - view) : (view - top) / (view + height)
      node.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4))
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [mode])

  return ref
}

/** Text that rolls into place whenever it changes, for prices and totals. */
export function Tick({ children }: { children: string }) {
  return (
    <span key={children} className="inline-block animate-tick">
      {children}
    </span>
  )
}
