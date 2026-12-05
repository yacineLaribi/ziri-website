"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { apiFetch, Category, formatDZD, Product } from "@/lib/api"
import { ChevronLeft, ChevronRight } from "lucide-react"

const fallbackCollections = [
  {
    name: "Kaftans",
    detail: "Flowing silhouettes with rich texture",
    image:
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Abayas",
    detail: "Modern elegance in every layer",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Essentials",
    detail: "Everyday pieces with a statement finish",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80",
  },
]

const fallbackProducts = [
  {
    name: "Golden Dune Set",
    price: "18,000 DA",
    image:
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Nour Loungewear",
    price: "9,500 DA",
    image:
      "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Sahara Coat",
    price: "24,000 DA",
    image:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Saffron Wrap",
    price: "12,000 DA",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80",
  },
]

export default function HomePage() {
  const [collections, setCollections] = useState(fallbackCollections)
  const [products, setProducts] = useState(fallbackProducts)
  const carouselRef = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const el = carouselRef.current
    if (!el) return
    let rafId: number
    const step = () => {
      if (!paused && el) {
        el.scrollLeft += 0.6
        if (el.scrollLeft >= el.scrollWidth / 2) {
          el.scrollLeft = 0
        }
      }
      rafId = requestAnimationFrame(step)
    }
    rafId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafId)
  }, [paused, collections])

  const slideCarousel = (dir: number) => {
    carouselRef.current?.scrollBy({ left: dir * 310, behavior: "smooth" })
  }

  useEffect(() => {
    apiFetch<{ categories: Category[] }>("/categories/")
      .then((res) => {
        if (res.categories?.length) {
          setCollections(
            res.categories.map((c) => ({
              name: c.name,
              slug: c.slug,
              detail: c.description || "Curated Algerian heritage",
              image:
                c.image ||
                "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
            })),
          )
        }
      })
      .catch(() => {})

    apiFetch<{ products: Product[] }>("/products/?featured=true")
      .then((res) => {
        if (res.products?.length) {
          setProducts(
            res.products.slice(0, 4).map((p) => ({
              name: p.name,
              slug: p.slug,
              price: formatDZD(p.price),
              image:
                p.image ||
                (p.images?.length ? p.images[0] : "") ||
                "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80",
            })),
          )
        }
      })
      .catch(() => {})
  }, [])

  return (
    <>
      <div className="top-bar">
        <div className="marquee-container">
          <div className="marquee-content">
            FREE DELIVERY IN ALGERIA • NEW SEASON DROP • CRAFTED WITH ALGERIAN HERITAGE • FREE DELIVERY IN ALGERIA • NEW
            SEASON DROP • CRAFTED WITH ALGERIAN HERITAGE •
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="brand-lockup">
          <Link href="/" className="brand-logo" aria-label="Ziri home">
            <img src="/logo.png" alt="Ziri logo" />
          </Link>
        </div>

        <nav className="nav-links" aria-label="Main navigation">
          <Link href="/products">New Arrivals</Link>
          <Link href="/products?category=clothing">Clothing</Link>
          <Link href="/products?category=essentials">Essentials</Link>
          <Link href="/products?category=accessories">Accessories</Link>
        </nav>

        <div className="nav-actions">
          <button type="button" className="icon-button" aria-label="Search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16L21 21" />
            </svg>
          </button>
          <Link href="/cart" className="icon-button" aria-label="Cart">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4h2l2.4 9.5a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L20 7H7" />
              <circle cx="10" cy="18" r="1.4" />
              <circle cx="17" cy="18" r="1.4" />
            </svg>
          </Link>
        </div>
      </header>

      <main className="page-shell">
        <section className="hero-section">
          <div className="hero-copy">
            <span className="eyebrow">ALGERIAN MODERN STYLE</span>
            <h1>
              Wear the spirit of<br />
              <span>North Africa</span>
            </h1>
            <p>
              Ziri blends refined Algerian craftsmanship with modern silhouettes for daily rituals, special moments, and
              effortless confidence.
            </p>

            <div className="cta-group">
              <Link href="/products" className="primary-button">
                Shop the drop
              </Link>
              <Link href="/products?category=clothing" className="secondary-button">
                Explore collections
              </Link>
            </div>

            <div className="hero-metrics">
              <div>
                <strong>12k+</strong>
                <span>global shoppers</span>
              </div>
              <div>
                <strong>4.9/5</strong>
                <span>community rating</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-card main-card">
              <img
                src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80"
                alt="Model in elegant clothing"
              />
            </div>
            <div className="visual-card floating-card">
              <img
                src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80"
                alt="Closeup of textured clothing detail"
              />
              <div className="price-pill">From $120</div>
            </div>
            <div className="star-mark">✦</div>
          </div>
        </section>

        <section
          className="w-full max-w-[1280px] mx-auto px-6 py-8 relative group"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        >
          <button
            type="button"
            aria-label="Previous categories"
            onClick={() => slideCarousel(-1)}
            className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-[#0d0b09]/85 border border-[#d8b36a]/40 text-[#d8b36a] items-center justify-center hover:bg-[#d8b36a] hover:text-[#120e0b] transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div
            ref={carouselRef}
            className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth"
            style={{ scrollbarWidth: "none" }}
          >
            {[...collections, ...collections].map((item, idx) => (
              <Link
                key={`${item.name}-${idx}`}
                href={`/products?category=${(item as { slug?: string }).slug || item.name.toLowerCase()}`}
                className="collection-card w-72 shrink-0 group/card"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="group-hover/card:scale-105 transition duration-500"
                />
                <div className="collection-info">
                  <span>{item.name}</span>
                  <p>{item.detail}</p>
                </div>
              </Link>
            ))}
          </div>
          <button
            type="button"
            aria-label="Next categories"
            onClick={() => slideCarousel(1)}
            className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-[#0d0b09]/85 border border-[#d8b36a]/40 text-[#d8b36a] items-center justify-center hover:bg-[#d8b36a] hover:text-[#120e0b] transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </section>

        <section className="products-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Curated edits</span>
              <h2>Featured pieces</h2>
            </div>
            <Link href="/products">View all</Link>
          </div>

          <div className="product-grid">
            {products.map((product) => (
              <Link
                key={product.name}
                href={`/product/${(product as { slug?: string }).slug || product.name.toLowerCase().replace(/\s+/g, "-")}`}
                className="product-card"
              >
                <div className="product-image">
                  <img src={product.image} alt={product.name} />
                </div>
                <div className="product-meta">
                  <h3>{product.name}</h3>
                  <p>{product.price}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="story-section">
          <div className="story-content">
            <span className="eyebrow">Born under the Algerian moon</span>
            <h2>Rooted in Algerian elegance, shaped for modern life.</h2>
          </div>
          <p>
            From warm desert tones to refined tailoring, every Ziri garment celebrates comfort, heritage, and impeccable
            finish. Designed for layering, gifting, and everyday luxury.
          </p>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-brand">
          <img src="/logo.png" alt="Ziri logo" />
          <div>
            <span>ZIRI</span>
            <p className="text-xs text-[#dabf8f] mt-0.5">Born under the Algerian moon</p>
          </div>
        </div>
        <div className="footer-links">
          <Link href="/products">Shop</Link>
          <Link href="/profile">Account</Link>
          <Link href="/admin">Admin</Link>
          <a href="https://www.instagram.com/ziri.collection.dz/?hl=en" target="_blank" rel="noreferrer">
            Instagram
          </a>
        </div>
      </footer>
    </>
  )
}
