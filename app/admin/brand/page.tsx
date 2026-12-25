"use client"

import { Download } from "lucide-react"
import { toast } from "sonner"
import { Logo, Mark, Wordmark } from "@/components/brand/logo"
import { Card, PageHeader } from "@/components/admin/ui"
import { BRAND } from "@/lib/brand"

const colours = [
  { name: "Night", hex: "#0A0C11", use: "Dark grounds: hero, story, footer" },
  { name: "Moonlight", hex: "#F1F3F4", use: "Light ground for shopping" },
  { name: "Ziri gold", hex: "#C9A66A", use: "Logo and accents, on night only" },
  { name: "Deep gold", hex: "#76581D", use: "Gold text on moonlight" },
  { name: "Star red", hex: "#B11E2D", use: "The star, sales, warnings" },
  { name: "Trim green", hex: "#1E4D38", use: "Trim, confirmation" },
]

const marks = [
  { file: "ziri-mark-gold.svg", label: "Gold, for dark photos and night", ground: "bg-night" },
  { file: "ziri-mark-ivory.svg", label: "Ivory, for busy dark photos", ground: "bg-night-3" },
  { file: "ziri-mark-ink.svg", label: "Ink, for light grounds and print", ground: "bg-chalk" },
]

export default function BrandPage() {
  return (
    <>
      <PageHeader title="Brand kit" description="For posts, tags, packaging and anyone who designs for Ziri." />

      <div className="space-y-4">
        <Card title="Logo">
          <div className="on-night grid place-items-center gap-10 rounded-md bg-night py-12 sm:grid-cols-2">
            <Logo layout="stacked" />
            <Logo />
          </div>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {marks.map((m) => (
              <li key={m.file}>
                <div className={`grid h-32 place-items-center rounded-md border border-line ${m.ground}`}>
                  <img src={`/brand/${m.file}`} alt="" className="h-16" />
                </div>
                <a href={`/brand/${m.file}`} download className="mt-2 flex items-center justify-between gap-2 text-[13px]">
                  <span className="text-muted">{m.label}</span>
                  <span className="flex items-center gap-1 font-semibold">
                    <Download className="size-3.5" /> SVG
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13px] text-muted">
            Keep clear space around the mark equal to the height of the star. Never recolour the star, stretch the mark
            or place gold on a light ground.
          </p>
        </Card>

        <Card title="Colour">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {colours.map((c) => (
              <li key={c.hex}>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(c.hex).then(() => toast(`${c.hex} copied`), () => {})}
                  className="block w-full text-left"
                >
                  <span className="block h-20 rounded-md border border-line" style={{ background: c.hex }} />
                  <span className="mt-2 block text-sm font-semibold">{c.name}</span>
                  <span className="block text-xs tabular-nums text-muted">{c.hex}</span>
                </button>
                <p className="mt-1 text-xs text-muted">{c.use}</p>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Type">
            <p className="display text-4xl">Archivo, wide</p>
            <p className="mb-4 mt-1 text-[13px] text-muted">Headlines and names: semibold, 116% width, tight spacing.</p>
            <p className="text-2xl font-semibold">Archivo</p>
            <p className="mb-4 text-[13px] text-muted">Text, buttons, prices and the dashboard.</p>
            <p className="font-mark text-3xl tracking-[0.3em]">ZIRI</p>
            <p className="mb-4 text-[13px] text-muted">Marcellus, for the wordmark only.</p>
            <p lang="ar" dir="rtl" className="text-left font-arabic text-4xl">
              {BRAND.arabic} · الجزائر
            </p>
            <p className="text-[13px] text-muted">Amiri, for Arabic.</p>
          </Card>
          <Card title="Signature">
            <p className="text-[13px] text-muted">The stitch band, drawn from the embroidery on the campaign tee.</p>
            <div className="mt-3 rounded-md bg-night py-4">
              <div className="band-night" />
            </div>
            <div className="mt-2 rounded-md border border-line py-4">
              <div className="band-light" />
            </div>
            <p className="mt-4 text-[13px] text-muted">The sleeve trim: green, red, green.</p>
            <div className="trim mt-2" />
          </Card>
        </div>

        <Card title="Voice">
          <div className="on-night flex flex-wrap items-center gap-6 rounded-md bg-night p-6 text-chalk">
            <Mark className="h-14 text-gold" />
            <div>
              <Wordmark className="text-xl text-gold" />
              <p className="mt-2 font-display font-semibold tracking-tight text-2xl">{BRAND.tagline}</p>
            </div>
          </div>
          <ul className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
            <li>
              <strong>Sure, not loud.</strong>
              <span className="block text-muted">Short sentences. No exclamation marks or countdown pressure.</span>
            </li>
            <li>
              <strong>Rooted.</strong>
              <span className="block text-muted">Speak of place: Algeria, its wilayas, its night.</span>
            </li>
            <li>
              <strong>Exact.</strong>
              <span className="block text-muted">State price, delivery and stock plainly. Promise only what we do.</span>
            </li>
          </ul>
        </Card>
      </div>
    </>
  )
}
