"use client"

import Link from "next/link"
import { ArrowRight, Banknote, MapPin, PackageSearch } from "lucide-react"
import { Mark } from "@/components/brand/logo"
import { DeliveryPicker } from "@/components/store/delivery-picker"
import { ProductGrid, ProductGridSkeleton } from "@/components/store/product-card"
import { LoadError } from "@/components/store/states"
import { button } from "@/components/ui/button"
import type { Category, Product } from "@/lib/api"
import { BRAND } from "@/lib/brand"
import { formatDZD, humanize, plural } from "@/lib/format"
import { gallery, swatchSpec, variantImage } from "@/lib/product"
import { useCatalog } from "@/lib/store"

const promises = [
  { icon: Banknote, title: "Cash on delivery", body: "Pay when your order is in your hands." },
  { icon: MapPin, title: "All 69 wilayas", body: "At home or at a pickup office, priced before you order." },
  { icon: PackageSearch, title: "Order tracking", body: "Follow it with your order number and phone." },
]

function Hero() {
  return (
    <section className="on-night bg-night text-chalk">
      <div className="grid lg:min-h-[min(44rem,calc(100dvh-7.5rem))] lg:grid-cols-[5fr_7fr]">
        <div className="zellij order-2 flex flex-col justify-center px-4 py-12 sm:px-6 lg:order-1 lg:py-16 lg:pl-[max(2.5rem,calc((100vw-1360px)/2+2.5rem))] lg:pr-10">
          <p className="eyebrow flex items-center gap-3 text-gold">
            Algerian clothing
            <span lang="ar" dir="rtl" className="font-arabic text-lg tracking-normal">
              {BRAND.arabic}
            </span>
          </p>
          <h1 className="display mt-5 animate-rise text-[clamp(2.6rem,4.9vw,4.4rem)]">
            Born under the <span className="block text-gold">Algerian moon</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-moon">
            The script, the stitch and the star of home, made to be worn every day.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/products" className={button({ variant: "gold", size: "lg" })}>
              Shop the collection
            </Link>
            <a href="#story" className={button({ variant: "outline-night", size: "lg" })}>
              Our mark
            </a>
          </div>
        </div>
        <div className="order-1 grid grid-cols-2 gap-px lg:order-2">
          {[
            { src: "/images/campaign-front.jpg", alt: "Ziri ivory tee with Algeria written in green calligraphy" },
            { src: "/images/campaign-back.jpg", alt: "Back of the tee, showing a column of Amazigh-style embroidery" },
          ].map((photo) => (
            <div key={photo.src} className="relative h-[46vh] min-h-72 lg:h-auto">
              <img src={photo.src} alt={photo.alt} className="absolute inset-0 size-full object-cover" />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Heading({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <h2 className="display text-3xl sm:text-4xl">{title}</h2>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-2 text-sm underline-offset-4 hover:underline">
          {link} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  )
}

function Categories({ categories }: { categories: Category[] }) {
  const stocked = categories.filter((c) => c.product_count > 0 || c.image)
  if (!stocked.length) return null
  return (
    <section className="wrap py-16 sm:py-20">
      <Heading title="Shop by category" />
      <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0">
        {stocked.map((category) => (
          <li key={category.id} className="w-[72%] shrink-0 snap-start sm:w-auto">
            <Link href={`/products?category=${category.slug}`} className="group relative block overflow-hidden bg-night">
              <div className="aspect-[4/5]">
                {category.image ? (
                  <img
                    src={category.image}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover transition duration-700 group-hover:scale-[1.04]"
                  />
                ) : (
                  <Mark className="mx-auto h-full w-1/3 text-gold/40" />
                )}
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night via-night/70 to-transparent p-5 pt-20 text-chalk">
                <h3 className="font-display text-2xl">{category.name}</h3>
                <p className="mt-1 flex items-center justify-between text-[13px] text-moon">
                  {category.product_count ? plural(category.product_count, "piece") : "Coming soon"}
                  <ArrowRight className="size-4 text-gold transition-transform group-hover:translate-x-1" />
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** A young catalogue deserves a full-width feature rather than a mostly empty grid. */
function Spotlight({ product }: { product: Product }) {
  const spec = swatchSpec(product)
  const variants = spec
    ? product.specifications[spec].map((value) => ({ value, image: variantImage(product, spec, value) }))
    : []

  return (
    <article className="grid overflow-hidden bg-paper md:grid-cols-2">
      <Link href={`/product/${product.slug}`} className="block aspect-[4/5] bg-sand md:aspect-auto md:min-h-[36rem]">
        <img src={gallery(product)[0]} alt={product.name} loading="lazy" className="size-full object-cover" />
      </Link>
      <div className="flex flex-col justify-center p-7 sm:p-12">
        <p className="eyebrow text-gold-deep">{product.category_name}</p>
        <h3 className="display mt-4 text-4xl sm:text-5xl">{product.name}</h3>
        <p className="mt-4 text-xl tabular-nums">{formatDZD(product.price)}</p>
        {variants.length > 1 && (
          <>
            <p className="mt-8 text-sm text-muted">{plural(variants.length, "colour")}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {variants.map(
                ({ value, image }) =>
                  image && (
                    <li key={value}>
                      <img
                        src={image}
                        alt={humanize(value)}
                        title={humanize(value)}
                        loading="lazy"
                        className="size-14 bg-sand object-cover"
                      />
                    </li>
                  ),
              )}
            </ul>
          </>
        )}
        <Link href={`/product/${product.slug}`} className={button({ size: "lg", className: "mt-9 self-start" })}>
          View the piece
        </Link>
      </div>
    </article>
  )
}

function Featured() {
  const { data, error, reload } = useCatalog()
  if (error && !data) return <LoadError message={error} retry={reload} />

  const products = data?.products ?? []
  const featured = products.filter((p) => p.is_featured)
  const shown = (featured.length ? featured : products).slice(0, 8)
  if (data && !shown.length) return null

  return (
    <section className="wrap py-16 sm:py-20">
      <Heading title={featured.length ? "Featured pieces" : "Latest pieces"} href="/products" link="View all" />
      {!data ? (
        <ProductGridSkeleton count={4} />
      ) : shown.length < 3 ? (
        <div className="space-y-6">
          {shown.map((p) => (
            <Spotlight key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <ProductGrid products={shown} />
      )}
    </section>
  )
}

const marks = [
  {
    title: "The fennec",
    body: "Algeria's national animal: small, alert and at home in the desert after dark.",
  },
  { title: "The star", body: "One red, four-pointed star between its ears. The light you find your way by." },
  { title: "The stitch", body: "Lozenges from Amazigh geometry, in the green and red we carry everywhere." },
]

function Story() {
  return (
    <section id="story" className="on-night zellij scroll-mt-20 bg-night text-chalk">
      <div className="wrap grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-2 lg:gap-20">
        <img
          src="/images/poster-night.jpg"
          alt="Ziri campaign at night: a dark tailored outfit beside a Ziri shopping bag"
          loading="lazy"
          className="mx-auto w-full max-w-lg"
        />
        <div>
          <p className="eyebrow text-gold">The mark</p>
          <h2 className="display mt-4 text-4xl sm:text-5xl">A fennec, a star and a night sky</h2>
          <dl className="mt-10 space-y-7">
            {marks.map((item) => (
              <div key={item.title} className="border-t border-chalk/15 pt-5">
                <dt className="font-display text-2xl text-gold">{item.title}</dt>
                <dd className="mt-2 max-w-md text-moon">{item.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="band-night opacity-80" />
    </section>
  )
}

export default function HomePage() {
  const { data } = useCatalog()

  return (
    <>
      <Hero />
      <ul className="grid border-b border-line bg-paper md:grid-cols-3 md:divide-x md:divide-line">
        {promises.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex items-center gap-4 px-6 py-5 md:justify-center">
            <Icon className="size-6 shrink-0 text-gold-deep" strokeWidth={1.5} />
            <div>
              <h2 className="text-sm font-semibold">{title}</h2>
              <p className="text-[13px] text-muted">{body}</p>
            </div>
          </li>
        ))}
      </ul>

      <Categories categories={data?.categories ?? []} />
      <Featured />
      <Story />

      <section className="wrap grid items-center gap-8 py-16 sm:py-24 md:grid-cols-2 md:gap-20">
        <div>
          <h2 className="display text-4xl">What does delivery cost where you are?</h2>
          <p className="mt-4 max-w-md text-muted">
            From Alger to Tamanrasset. Choose your wilaya and we remember it for checkout.
          </p>
          <Link href="/delivery" className="mt-5 inline-block text-sm underline underline-offset-4">
            See every wilaya
          </Link>
        </div>
        <DeliveryPicker id="home-wilaya" large />
      </section>

      <section className="border-t border-line px-4 py-16 text-center">
        <div className="band-light mx-auto max-w-xs" />
        <h2 className="display mt-6 text-3xl">See the next drop first</h2>
        <a
          href={BRAND.instagramUrl}
          target="_blank"
          rel="noreferrer"
          className={button({ variant: "outline", className: "mt-6" })}
        >
          Follow {BRAND.instagramHandle}
        </a>
      </section>
    </>
  )
}
