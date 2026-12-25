import type { Metadata, Viewport } from "next"
import { Amiri, Archivo, Marcellus } from "next/font/google"
import type { ReactNode } from "react"
import { Toaster } from "sonner"
import { BRAND, SITE_URL } from "@/lib/brand"
import "./globals.css"

// Used only for the wordmark, so it needs no extended characters.
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-marcellus" })
const archivo = Archivo({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-archivo" })
const amiri = Amiri({ subsets: ["arabic"], weight: "400", variable: "--font-amiri" })

const description = `${BRAND.tagline}. Algerian clothing, delivered to all 69 wilayas with cash on delivery.`

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `Ziri · ${BRAND.tagline}`, template: "%s · Ziri" },
  description,
  openGraph: { siteName: BRAND.name, type: "website", description },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#0a0c11" }

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${marcellus.variable} ${archivo.variable} ${amiri.variable}`}>
      <body>
        {children}
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: { background: "#0d1016", color: "#f1f3f4", border: "1px solid #202631", borderRadius: 999 },
          }}
        />
      </body>
    </html>
  )
}
