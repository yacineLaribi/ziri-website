"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Mark, Star } from "@/components/brand/logo"
import { Reveal, useProgress } from "@/components/motion"
import { ColourStrips } from "@/components/store/colour-strips"
import { DeliveryPicker } from "@/components/store/delivery-picker"
import { ProductGrid, ProductGridSkeleton } from "@/components/store/product-card"
import { LoadError } from "@/components/store/states"
import { button } from "@/components/ui/button"
import type { Category, Product } from "@/lib/api"
import { formatDZD, plural } from "@/lib/format"
import { gallery, swatchSpec, variantImage } from "@/lib/product"
import { useCatalog } from "@/lib/store"
import { cn } from "@/lib/utils"

const heroPhotos = [
  { colour: "navy", alt: "Man on a stool wearing the Ziri half-zip in navy with wide-leg trousers" },
  { colour: "white", alt: "The same half-zip in white" },
  { colour: "black", alt: "The same half-zip in black" },
]

/** The half-zip inside a rising moon. Scrolling lets the moonlight fill the screen, then changes the colour. */
function Hero() {
  const ref = useProgress<HTMLElement>()

  return (
    <section
      ref={ref}
      data-night-hero
      className="hero on-night relative -mt-[72px] h-[320svh] bg-night text-chalk motion-reduce:h-svh"
    >
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        <div className="absolute inset-0 animate-moonrise">
          <div className="hero-crescent absolute rounded-full bg-gold" />
          <div className="hero-moon absolute inset-0 bg-chalk text-ink">
            <div className="hero-figure absolute bottom-0">
              {heroPhotos.map(({ colour, alt }, i) => (
                <img
                  key={colour}
                  src={`/images/hero-${colour}-1600.webp`}
                  srcSet={`/images/hero-${colour}-900.webp 900w, /images/hero-${colour}-1600.webp 1600w`}
                  sizes="(min-width: 64rem) 64vw, 145vw"
                  alt={alt}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  className={cn("absolute inset-0 size-full", i > 0 && `hero-layer-${i}`)}
                />
              ))}
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className={cn(
                    "absolute inset-y-0 w-[5px] bg-[linear-gradient(90deg,var(--color-emerald)_0_2px,var(--color-star)_2px_3px,var(--color-emerald)_3px)]",
                    `hero-seam-${n}`,
                  )}
                />
              ))}
            </div>
            <div className="hero-caption wrap absolute inset-x-0 top-0 pt-24 lg:inset-y-0 lg:flex lg:flex-col lg:justify-center lg:pt-0">
              <p className="display max-w-[11em] text-[clamp(1.9rem,8.2vw,3rem)] lg:max-w-[8.5em] lg:text-[clamp(2.75rem,4vw,4.75rem)]">
                The stitch and the star of home, made to be worn every day.
              </p>
              <p className="mt-5 flex gap-5 text-lg font-semibold lg:mt-10 lg:text-xl">
                <span className="hero-navy">Navy</span>
                <span className="hero-white">White</span>
                <span className="hero-black">Black</span>
              </p>
            </div>
          </div>
        </div>

        <div className="hero-title wrap pointer-events-none absolute inset-x-0 bottom-0 pb-10 sm:pb-14 lg:top-0 lg:flex lg:flex-col lg:justify-center lg:pb-0">
          <h1 className="display text-[clamp(2.9rem,13vw,5rem)] leading-[0.92] lg:text-[clamp(3.75rem,6.9vw,6.5rem)]">
            {["Born under", "the Algerian", "moon"].map((line, i) => (
              <span key={line} className="-mb-[0.14em] block overflow-hidden pb-[0.14em]">
                <span className="inline-block animate-line-up" style={{ animationDelay: `${150 + i * 110}ms` }}>
                  {line}
                  {i === 2 && <Star className="ml-[0.18em] inline-block size-[0.42em] text-star" />}
                </span>
              </span>
            ))}
          </h1>
          <div className="pointer-events-auto mt-8 w-fit animate-rise" style={{ animationDelay: "550ms" }}>
            <Link href="/products" className={button({ variant: "gold", size: "lg" })}>
              Shop the collection
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/** For a piece without a photo per colour. */
function Spotlight({ product }: { product: Product }) {
  return (
    <article className="grid items-end gap-8 lg:grid-cols-[7fr_5fr] lg:gap-0">
      <Reveal effect="wipe">
        <Link href={`/product/${product.slug}`} className="block aspect-[4/5] bg-sand lg:aspect-auto lg:h-[86svh]">
          <img src={gallery(product)[0]} alt={product.name} loading="lazy" className="size-full object-cover" />
        </Link>
      </Reveal>
      <Reveal className="px-4 sm:px-6 lg:p-14">
        <h3 className="display text-5xl sm:text-6xl">{product.name}</h3>
        <p className="mt-4 text-lg tabular-nums text-muted">{formatDZD(product.price)}</p>
        <Link href={`/product/${product.slug}`} className={button({ size: "lg", className: "mt-8" })}>
          View the piece
        </Link>
      </Reveal>
    </article>
  )
}

/** A young catalogue deserves full-width features rather than a mostly empty grid. */
function Feature({ product }: { product: Product }) {
  const spec = swatchSpec(product)
  const variants = spec
    ? product.specifications[spec].flatMap((value) => {
        const image = variantImage(product, spec, value)
        return image ? [{ value, image }] : []
      })
    : []
  return spec && variants.length > 2 ? (
    <ColourStrips product={product} spec={spec} variants={variants} />
  ) : (
    <Spotlight product={product} />
  )
}

function Pieces() {
  const { data, error, reload } = useCatalog()
  if (error && !data) return <LoadError message={error} retry={reload} />

  const products = data?.products ?? []
  const featured = products.filter((p) => p.is_featured)
  const shown = (featured.length ? featured : products).slice(0, 8)
  if (data && !shown.length) return null

  if (data && shown.length < 3) {
    return (
      <section aria-label="Featured pieces" className="space-y-24 pt-20 sm:pt-32">
        {shown.map((p) => (
          <Feature key={p.id} product={p} />
        ))}
      </section>
    )
  }
  return (
    <section className="wrap pt-20 sm:pt-32">
      <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h2 className="display text-5xl sm:text-7xl">{featured.length ? "Featured" : "Latest"}</h2>
        <Link href="/products" className={button({ variant: "outline" })}>
          View all
        </Link>
      </Reveal>
      {data ? <ProductGrid products={shown} /> : <ProductGridSkeleton count={4} />}
    </section>
  )
}

function CategoryTile({ category }: { category: Category }) {
  const ref = useProgress<HTMLAnchorElement>("across")
  return (
    <Link
      ref={ref}
      href={`/products?category=${category.slug}`}
      className="on-night group relative block h-[78svh] min-h-[28rem] overflow-hidden bg-night text-chalk"
    >
      {category.image ? (
        <img
          src={category.image}
          alt=""
          loading="lazy"
          className="absolute inset-x-0 -top-[8%] h-[116%] w-full object-cover object-top transition-[scale] duration-1000 ease-out-soft group-hover:scale-105"
          style={{ transform: "translateY(calc((var(--p, 0.5) - 0.5) * 12%))" }}
        />
      ) : (
        <Mark className="absolute inset-0 m-auto h-1/3 text-gold" />
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-night/90 to-transparent p-5 pt-40 sm:p-8 sm:pt-40">
        <div>
          <h3 className="display text-5xl sm:text-6xl">{category.name}</h3>
          <p className="mt-2 text-chalk/80">
            {category.product_count ? plural(category.product_count, "piece") : "Coming soon"}
          </p>
        </div>
        <span className="grid size-14 shrink-0 place-items-center rounded-full border border-chalk/40 transition-colors duration-500 group-hover:border-chalk group-hover:bg-chalk group-hover:text-night">
          <ArrowRight className="size-5 transition-transform duration-500 ease-out-soft group-hover:-rotate-45" />
        </span>
      </div>
    </Link>
  )
}

function Categories({ categories }: { categories: Category[] }) {
  const stocked = categories.filter((c) => c.product_count > 0 || c.image)
  if (!stocked.length) return null
  return (
    <section aria-label="Shop by category" className="pt-20 sm:pt-32">
      <ul className={cn("grid gap-[3px]", stocked.length > 1 && "sm:grid-cols-2", stocked.length > 2 && "lg:grid-cols-3")}>
        {stocked.map((category, i) => (
          <Reveal as="li" effect="wipe" key={category.id} delay={i * 120}>
            <CategoryTile category={category} />
          </Reveal>
        ))}
      </ul>
    </section>
  )
}

const promises = [
  ["Pay in cash", "Pay when your order is in your hands. No card, no account."],
  ["Home or office pickup", "In all 69 wilayas, with both prices shown before you order."],
  ["Follow your order", "Your order number and phone are all you need."],
]

function Delivery() {
  return (
    <section className="wrap grid gap-x-20 gap-y-14 py-24 sm:py-36 lg:grid-cols-2">
      <Reveal>
        <h2 className="display text-5xl sm:text-6xl">What does delivery cost where you are?</h2>
        <div className="mt-10 max-w-xl">
          <DeliveryPicker id="home-wilaya" large />
        </div>
        <Link href="/delivery" className="mt-6 inline-block text-sm underline underline-offset-4">
          See every wilaya
        </Link>
      </Reveal>
      <ul className="self-end">
        {promises.map(([title, body], i) => (
          <Reveal as="li" key={title} delay={i * 90} className="border-t border-ink/15 py-7">
            <h3 className="font-display text-2xl font-semibold tracking-tight">{title}</h3>
            <p className="mt-1.5 text-muted">{body}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  )
}

const marks = [
  ["The fennec", "Algeria's national animal: small, alert and at home in the desert after dark."],
  ["The star", "One red, four-pointed star between its ears. The light you find your way by."],
  ["The stitch", "Lozenges from Amazigh geometry, in the green and red we carry everywhere."],
]

function Story() {
  return (
    <section id="story" className="on-night grid bg-night text-chalk lg:grid-cols-2">
      <Reveal effect="wipe" className="lg:sticky lg:top-0 lg:h-svh">
        <img
          src="/images/poster-night.jpg"
          alt="Ziri campaign at night: a dark tailored outfit beside a Ziri shopping bag"
          loading="lazy"
          className="size-full object-cover"
        />
      </Reveal>
      <div className="px-4 py-20 sm:px-6 lg:px-16 lg:py-[22svh]">
        <h2 className="display text-5xl sm:text-6xl xl:text-7xl">A fennec, a star and a night sky</h2>
        <dl className="mt-16 lg:mt-[22svh]">
          {marks.map(([title, body]) => (
            <Reveal key={title} className="border-t border-chalk/20 py-10 lg:min-h-[34svh]">
              <dt className="display text-4xl text-gold sm:text-5xl">{title}</dt>
              <dd className="mt-4 max-w-md text-lg text-moon">{body}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  )
}

export default function HomePage() {
  const { data } = useCatalog()

  return (
    <>
      <Hero />
      <Pieces />
      <Categories categories={data?.categories ?? []} />
      <Delivery />
      <Story />
    </>
  )
}
