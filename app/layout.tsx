import type { Metadata, Viewport } from "next"
import { Amiri, Instrument_Sans, Marcellus } from "next/font/google"
import type { ReactNode } from "react"
import { Toaster } from "sonner"
import { BRAND, SITE_URL } from "@/lib/brand"
import "./globals.css"

const marcellus = Marcellus({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--font-marcellus" })
const instrument = Instrument_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-instrument" })
const amiri = Amiri({ subsets: ["arabic"], weight: "400", variable: "--font-amiri" })

const description = `${BRAND.tagline}. Algerian clothing, delivered to all 69 wilayas with cash on delivery.`

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `Ziri · ${BRAND.tagline}`, template: "%s · Ziri" },
  description,
  openGraph: { siteName: BRAND.name, type: "website", description },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#100e0c" }

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${marcellus.variable} ${instrument.variable} ${amiri.variable}`}>
      <body>
        {children}
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: { background: "#17140f", color: "#f6f2ea", border: "1px solid #2a251f" },
          }}
        />
      </body>
    </html>
  )
}
