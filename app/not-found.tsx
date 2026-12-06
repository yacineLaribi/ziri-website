import Link from "next/link"

export default function NotFound() {
  return (
    <div className="min-h-screen ziri-zellij-bg text-[#f7f1e7] flex flex-col items-center justify-center px-6 text-center">
      <img src="/logo.png" alt="Ziri logo" className="h-32 w-auto mb-6" />
      <span className="text-xs uppercase tracking-[0.28em] text-[#dabf8f]">
        Born under the Algerian moon
      </span>
      <h1 className="font-serif text-7xl md:text-8xl text-[#d8b36a] mt-4">404</h1>
      <h2 className="font-serif text-2xl md:text-3xl text-[#f7f1e7] mt-2">
        This piece could not be found
      </h2>
      <p className="text-sm text-[#dabf8f] max-w-md mt-3 leading-relaxed">
        The page you are looking for may have moved or no longer exists in the Ziri collection.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
        <Link
          href="/"
          className="px-6 py-3 rounded-xl bg-[#d8b36a] text-[#120e0b] text-sm font-semibold hover:bg-[#e5c37d] transition"
        >
          Return Home
        </Link>
        <Link
          href="/products"
          className="px-6 py-3 rounded-xl border border-[#d8b36a]/40 text-sm text-[#d8b36a] hover:bg-[#d8b36a]/10 transition"
        >
          Browse Collection
        </Link>
      </div>
    </div>
  )
}

