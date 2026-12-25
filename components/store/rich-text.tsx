import type { ReactNode } from "react"

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&nbsp;": " " }

/** Older descriptions may contain HTML. Keep the structure, drop the markup. */
function toPlain(raw: string) {
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw
  return raw
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<br\s*\/?>|<\/(p|li|h\d|div)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|nbsp);/g, (entity) => ENTITIES[entity])
}

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>
    return part
  })
}

/** Renders a small Markdown subset as React elements, so stored text can never inject HTML. */
export function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let list: string[] = []
  const flush = () => {
    if (!list.length) return
    blocks.push(
      <ul key={`l${blocks.length}`} className="list-disc space-y-1 pl-5">
        {list.map((item, i) => (
          <li key={i}>{inline(item)}</li>
        ))}
      </ul>,
    )
    list = []
  }
  for (const line of toPlain(text).split("\n")) {
    const value = line.trim()
    if (value.startsWith("- ")) {
      list.push(value.slice(2))
      continue
    }
    flush()
    if (!value) continue
    const heading = value.match(/^#{1,3} (.+)/)
    blocks.push(
      heading ? (
        <h3 key={blocks.length} className="font-display font-semibold tracking-tight text-lg text-ink">
          {inline(heading[1])}
        </h3>
      ) : (
        <p key={blocks.length}>{inline(value)}</p>
      ),
    )
  }
  flush()
  return <div className="space-y-3">{blocks}</div>
}
